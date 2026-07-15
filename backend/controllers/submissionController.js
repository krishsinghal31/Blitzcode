const db = require('../db');
const { uploadSubmissionCode, downloadAndDecompressCode } = require('../services/cloudinaryService');
const { batchEvaluateCode, executeCode } = require('../services/pistonService');
const { delCache, getCache, setCache } = require('../redis');
const { ensureTestCasesExist } = require('../services/testcaseService');
const { getRunTestCases, prepareRunTestCases, scheduleBackgroundTestCaseGeneration } = require('../services/exampleRunService');

// Process a code submission (Gzip, Cloudinary raw, Piston batch run, log in DB, cache)
const submitCode = async (req, res) => {
  const { problemId, code, language, isRunOnly, customInput } = req.body;
  const userId = req.user.id;

  try {
    console.log(`[SUBMISSIONS] Processing submission for User: ${userId}, Problem: ${problemId}, Language: ${language}, isRunOnly: ${isRunOnly}...`);

    if (!problemId || !code || !language) {
      console.warn('[SUBMISSIONS WARN] Submission rejected: Missing required fields.');
      return res.status(400).json({ error: 'Missing mandatory submission fields.' });
    }

    // 1. Verify problem exists
    const problemRes = await db.query(
      'SELECT id, title, actual_solution, actual_solution_language FROM problems WHERE id = $1',
      [problemId]
    );
    if (problemRes.rows.length === 0) {
      console.warn(`[SUBMISSIONS WARN] Problem ID ${problemId} not found in database.`);
      return res.status(404).json({ error: 'Problem not found.' });
    }
    const problem = problemRes.rows[0];

    // 2. Check if we are running in evaluation / Run Code mode (non-persistent)
    if (isRunOnly) {
      // Kick off Groq hidden-case generation + example sync in background (never blocks run)
      scheduleBackgroundTestCaseGeneration(problemId);

      let testCases = [];

      if (customInput && customInput.trim()) {
        console.log(`[SUBMISSIONS] Custom input provided. Running reference solution to generate expected output...`);
        const refResult = await executeCode(problem.actual_solution, problem.actual_solution_language, customInput, problemId);
        
        if (refResult.status === 'Compilation Error' || refResult.status === 'Runtime Error') {
          console.error(`[SUBMISSIONS ERROR] Reference solution failed to run on custom input: ${refResult.stderr || refResult.compile_output}`);
          return res.status(500).json({ error: 'Reference solution execution failed on custom input.' });
        }

        testCases = [{
          id: 0,
          input: customInput,
          expected_output: refResult.stdout + '\n'
        }];
      } else {
        testCases = await prepareRunTestCases(problemId, problem);
        console.log(`[SUBMISSIONS] Running code against ${testCases.length} resolved example test case(s)...`);
      }

      if (testCases.length === 0) {
        return res.status(400).json({ error: 'No examples available to run against for this problem.' });
      }

      const evaluation = await batchEvaluateCode(code, language, testCases, problemId, {
        flexibleCompare: false
      });

      return res.status(200).json({
        isRunOnly: true,
        total_test_cases: testCases.length,
        ...evaluation
      });
    }

    // 3. Otherwise, normal submission code proceeds (persistent)
    // Await test case generation to ensure we have all 100 edge cases
    await ensureTestCasesExist(problemId);

    // Fetch or compute the next incremental submission_no for this user & problem
    const subNoRes = await db.query(
      'SELECT COALESCE(MAX(submission_no), 0) + 1 AS next_no FROM submissions WHERE user_id = $1 AND problem_id = $2',
      [userId, problemId]
    );
    const nextSubmissionNo = subNoRes.rows[0].next_no;

    // Compress user code (gzip) and upload raw resource to Cloudinary
    const cloudinaryUrl = await uploadSubmissionCode(code, problemId, nextSubmissionNo, language);

    // Fetch all test cases for this problem (both sample and generated cases)
    const testCasesRes = await db.query(
      'SELECT id, input, expected_output FROM test_cases WHERE problem_id = $1 ORDER BY id ASC',
      [problemId]
    );

    if (testCasesRes.rows.length === 0) {
      console.error(`[SUBMISSIONS ERROR] Problem ID ${problemId} has no test cases associated in the database.`);
      return res.status(500).json({ error: 'Internal evaluation error. Problem lacks test cases.' });
    }

    const testCases = testCasesRes.rows;

    // Batch execute user code against all test cases via Piston
    const evaluation = await batchEvaluateCode(code, language, testCases, problemId);

    // Record submission log in database
    const subInsert = await db.query(
      `INSERT INTO submissions 
      (user_id, problem_id, submission_no, language, code_cloudinary_url, status, runtime, memory, failed_on_test_case_no) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
      RETURNING id, created_at`,
      [
        userId,
        problemId,
        nextSubmissionNo,
        language.trim(),
        cloudinaryUrl,
        evaluation.status,
        evaluation.runtime,
        evaluation.memory,
        evaluation.failed_on_test_case_no
      ]
    );

    const newSubId = subInsert.rows[0].id;
    console.log(`[SUBMISSIONS] Stored submission log ID: ${newSubId}. Invalidate stats caches.`);

    // Flush cache
    await delCache('problems_list'); // Solved counters changed
    await delCache(`user_stats:${userId}`); // Solved ratios changed

    return res.status(201).json({
      submissionId: newSubId,
      submissionNo: nextSubmissionNo,
      code_cloudinary_url: cloudinaryUrl,
      created_at: subInsert.rows[0].created_at,
      ...evaluation
    });
  } catch (error) {
    console.error('[SUBMISSIONS ERROR] Processing submission failed:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(`Arguments - User: ${userId}, Problem: ${problemId}, Language: ${language}`);
    console.error(error.stack);
    return res.status(500).json({ error: 'Internal code evaluation and storage pipeline failed.' });
  }
};

// Fetch user's submission history for a specific problem
const getSubmissionsByProblem = async (req, res) => {
  const { id } = req.params; // Problem ID
  const userId = req.user.id;
  try {
    console.log(`[SUBMISSIONS] Fetching history for User: ${userId}, Problem ID: ${id}...`);

    const result = await db.query(
      `SELECT id, submission_no, language, code_cloudinary_url, status, runtime, memory, created_at 
      FROM submissions 
      WHERE user_id = $1 AND problem_id = $2 
      ORDER BY submission_no DESC`,
      [userId, id]
    );

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error(`[SUBMISSIONS ERROR] Failed to fetch submission history for user ${userId}, problem ${id}:`);
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return res.status(500).json({ error: 'Failed to retrieve submission logs.' });
  }
};

// Fetch global dashboard stats for user (solved problems by difficulty, recent list)
const getUserStats = async (req, res) => {
  const userId = req.user.id;
  try {
    console.log(`[SUBMISSIONS] Fetching dashboard metrics for User: ${userId}...`);

    // 1. Try to serve from Redis Cache
    const cacheKey = `user_stats:${userId}`;
    const cachedStats = await getCache(cacheKey);
    if (cachedStats) {
      console.log(`[SUBMISSIONS] Serving stats for User: ${userId} from Redis cache.`);
      return res.status(200).json(cachedStats);
    }

    // 2. Fetch solved totals grouped by difficulty and code snippets to split by Arena
    const difficultyQuery = `
      SELECT p.difficulty, p.code_snippets, COUNT(DISTINCT s.problem_id) as count
      FROM submissions s
      JOIN problems p ON s.problem_id = p.id
      WHERE s.user_id = $1 AND s.status = 'Accepted'
      GROUP BY p.difficulty, p.code_snippets
    `;
    const diffRes = await db.query(difficultyQuery, [userId]);
    
    const solvedCountsDsa = { Easy: 0, Medium: 0, Hard: 0, Total: 0 };
    const solvedCountsCp = { Easy: 0, Medium: 0, Hard: 0, Total: 0 };

    diffRes.rows.forEach(row => {
      const isDsa = row.code_snippets && Object.keys(row.code_snippets).length > 0;
      const count = parseInt(row.count) || 0;
      const target = isDsa ? solvedCountsDsa : solvedCountsCp;
      target[row.difficulty] = (target[row.difficulty] || 0) + count;
      target.Total += count;
    });

    // Fetch total problems count in database to draw ratios
    const totalsQuery = `
      SELECT difficulty, code_snippets, COUNT(*) as total
      FROM problems
      GROUP BY difficulty, code_snippets
    `;
    const totalsRes = await db.query(totalsQuery);
    
    const platformTotalsDsa = { Easy: 0, Medium: 0, Hard: 0, Total: 0 };
    const platformTotalsCp = { Easy: 0, Medium: 0, Hard: 0, Total: 0 };

    totalsRes.rows.forEach(row => {
      const isDsa = row.code_snippets && Object.keys(row.code_snippets).length > 0;
      const total = parseInt(row.total) || 0;
      const target = isDsa ? platformTotalsDsa : platformTotalsCp;
      target[row.difficulty] = (target[row.difficulty] || 0) + total;
      target.Total += total;
    });

    // 3. Fetch recent submissions list
    const recentQuery = `
      SELECT s.id, s.submission_no, s.language, s.status, s.runtime, s.created_at, p.id as problem_id, p.title as problem_title, p.difficulty, p.code_snippets
      FROM submissions s
      JOIN problems p ON s.problem_id = p.id
      WHERE s.user_id = $1
      ORDER BY s.created_at DESC
      LIMIT 10
    `;
    const recentRes = await db.query(recentQuery, [userId]);
    const recentSubmissions = recentRes.rows.map(row => ({
      ...row,
      is_dsa: row.code_snippets && Object.keys(row.code_snippets).length > 0
    }));

    const dashboardStats = {
      dsa: {
        solvedCounts: solvedCountsDsa,
        platformTotals: platformTotalsDsa
      },
      cp: {
        solvedCounts: solvedCountsCp,
        platformTotals: platformTotalsCp
      },
      recentSubmissions
    };

    console.log(`[SUBMISSIONS] Compiled dashboard stats for User: ${userId}. Caching in Redis...`);

    // 4. Save cache (expires in 5 minutes)
    await setCache(cacheKey, dashboardStats, 300);

    return res.status(200).json(dashboardStats);
  } catch (error) {
    console.error(`[SUBMISSIONS ERROR] Failed to fetch stats metrics for user ID ${userId}:`);
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return res.status(500).json({ error: 'Failed to compile stats profiles.' });
  }
};

const getSubmissionCode = async (req, res) => {
  const submissionId = req.params.id;
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    console.log(`[SUBMISSIONS] Requesting code decompression for Submission ID: ${submissionId} by User ID: ${userId}...`);

    // 1. Fetch submission details
    const submissionRes = await db.query(
      'SELECT user_id, code_cloudinary_url, language FROM submissions WHERE id = $1',
      [submissionId]
    );

    if (submissionRes.rows.length === 0) {
      console.warn(`[SUBMISSIONS WARN] Submission ID ${submissionId} not found.`);
      return res.status(404).json({ error: 'Submission not found.' });
    }

    const submission = submissionRes.rows[0];

    // 2. Authorization check: User can only view their own submissions unless they are admin or superadmin
    if (submission.user_id !== userId && userRole !== 'admin' && userRole !== 'superadmin') {
      console.warn(`[SUBMISSIONS WARN] Access denied to view submission code. Req User ID: ${userId}, Owner ID: ${submission.user_id}`);
      return res.status(403).json({ error: 'Access denied. You do not have permission to view this submission.' });
    }

    // 3. Fetch and decompress the code from Cloudinary URL
    const codeContent = await downloadAndDecompressCode(submission.code_cloudinary_url);

    return res.status(200).json({
      code: codeContent,
      language: submission.language
    });
  } catch (error) {
    console.error(`[SUBMISSIONS ERROR] Failed to fetch and decompress code for Submission ID ${submissionId}:`, error);
    return res.status(500).json({ error: 'Failed to retrieve code submission. Please check if your Cloudinary storage is active.' });
  }
};

module.exports = {
  submitCode,
  getSubmissionsByProblem,
  getUserStats,
  getSubmissionCode
};
