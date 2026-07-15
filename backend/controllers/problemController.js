const db = require('../db');
const { getCache, setCache, delCache } = require('../redis');
const { ensureTestCasesExist } = require('../services/testcaseService');

// Fetch all problems (cached via Redis)
const getProblems = async (req, res) => {
  try {
    console.log('[PROBLEMS] Fetching problems list...');
    
    // 1. Try to fetch from Redis Cache
    const cachedProblems = await getCache('problems_list');
    if (cachedProblems) {
      console.log('[PROBLEMS] Serving problems list from Redis cache.');
      return res.status(200).json(cachedProblems);
    }

    // 2. Cache miss - Fetch from PG Database
    const queryStr = `
      SELECT id, title, difficulty, tags, time_limit, memory_limit, code_snippets, created_at,
      (SELECT COUNT(DISTINCT user_id) FROM submissions WHERE problem_id = problems.id AND status = 'Accepted') as solved_count,
      (SELECT COUNT(*) FROM submissions WHERE problem_id = problems.id) as total_submissions
      FROM problems
      ORDER BY id ASC
    `;
    
    const result = await db.query(queryStr);
    const problems = result.rows.map(row => {
      const solved = parseInt(row.solved_count) || 0;
      const total = parseInt(row.total_submissions) || 0;
      const successRate = total > 0 ? ((solved / total) * 100).toFixed(1) : '0.0';
      return {
        ...row,
        solved_count: solved,
        total_submissions: total,
        success_rate: `${successRate}%`,
        is_dsa: row.code_snippets && Object.keys(row.code_snippets).length > 0
      };
    });

    console.log(`[PROBLEMS] Fetched ${problems.length} problems from database. Saving to Redis...`);

    // 3. Save to Redis Cache (expires in 10 minutes)
    await setCache('problems_list', problems, 600);

    return res.status(200).json(problems);
  } catch (error) {
    console.error('[PROBLEMS ERROR] Failed to fetch problems list in getProblems controller:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return res.status(500).json({ error: 'Failed to fetch problems.' });
  }
};

// Fetch single problem by ID (description and sample test cases only)
const getProblemById = async (req, res) => {
  const { id } = req.params;
  try {
    console.log(`[PROBLEMS] Fetching details for Problem ID: ${id}...`);

    // 1. Try to fetch from Redis Cache
    const cacheKey = `problem_detail:${id}`;
    const cachedProblem = await getCache(cacheKey);
    if (cachedProblem) {
      console.log(`[PROBLEMS] Serving Problem ID: ${id} from Redis cache.`);
      const { scheduleBackgroundTestCaseGeneration } = require('../services/exampleRunService');
      scheduleBackgroundTestCaseGeneration(parseInt(id, 10));
      return res.status(200).json(cachedProblem);
    }

    // 2. Fetch problem details from PG
    const problemRes = await db.query('SELECT * FROM problems WHERE id = $1', [id]);
    if (problemRes.rows.length === 0) {
      console.warn(`[PROBLEMS WARN] Problem ID: ${id} not found in database.`);
      return res.status(404).json({ error: 'Problem not found.' });
    }

    const problem = problemRes.rows[0];

    // 3. Fetch only sample test cases for UI rendering
    const samplesRes = await db.query(
      'SELECT input, expected_output FROM test_cases WHERE problem_id = $1 AND is_sample = TRUE ORDER BY id ASC',
      [id]
    );

    const problemDetails = {
      id: problem.id,
      title: problem.title,
      description: problem.description,
      difficulty: problem.difficulty,
      time_limit: problem.time_limit,
      memory_limit: problem.memory_limit,
      samples: samplesRes.rows,
      hints: problem.hints || [],
      topics: problem.topics || [],
      constraints: problem.constraints || [],
      examples: problem.examples || [],
      follow_ups: problem.follow_ups || [],
      code_snippets: problem.code_snippets || {}
    };

    console.log(`[PROBLEMS] Fetched Problem ID: ${id} from DB. Caching to Redis...`);

    // Warm up hidden test cases + example samples in background (non-blocking)
    const { scheduleBackgroundTestCaseGeneration } = require('../services/exampleRunService');
    scheduleBackgroundTestCaseGeneration(parseInt(id, 10));

    // 4. Save to Redis Cache (expires in 1 hour)
    await setCache(cacheKey, problemDetails, 3600);

    return res.status(200).json(problemDetails);
  } catch (error) {
    console.error(`[PROBLEMS ERROR] Failed to fetch problem ID ${id} in getProblemById controller:`);
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return res.status(500).json({ error: 'Failed to fetch problem details.' });
  }
};

// Create a new problem (LLM Automated 100 Edge Cases)
const createProblem = async (req, res) => {
  const {
    title,
    description,
    difficulty,
    actual_solution,
    actual_solution_language,
    time_limit,
    memory_limit,
    tags,
    samples // Array of { input, expected_output }
  } = req.body;

  const client = await db.pool.connect();
  try {
    console.log(`[PROBLEMS] Creating new problem: "${title}" (${difficulty})...`);

    if (!title || !description || !difficulty || !actual_solution || !actual_solution_language) {
      console.warn('[PROBLEMS WARN] Creation failed: Missing required fields.');
      return res.status(400).json({ error: 'Please fill in all mandatory fields.' });
    }

    await client.query('BEGIN');

    // 1. Insert problem metadata into PostgreSQL
    const problemInsert = await client.query(
      `INSERT INTO problems 
      (title, description, difficulty, actual_solution, actual_solution_language, time_limit, memory_limit, tags) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
      RETURNING id, title`,
      [
        title.trim(),
        description.trim(),
        difficulty,
        actual_solution,
        actual_solution_language.toLowerCase().trim(),
        time_limit || 2.0,
        memory_limit || 256.0,
        tags ? tags.trim() : ''
      ]
    );

    const problemId = problemInsert.rows[0].id;
    console.log(`[PROBLEMS] Stored metadata. Problem ID: ${problemId}. Inserting sample test cases...`);

    // 2. Insert sample test cases provided by admin
    if (samples && Array.isArray(samples)) {
      for (const sample of samples) {
        await client.query(
          'INSERT INTO test_cases (problem_id, input, expected_output, is_sample) VALUES ($1, $2, $3, $4)',
          [problemId, sample.input, sample.expected_output, true]
        );
      }
    }

    // 3. Request LLM (Gemini) to generate and compile 100 edge cases
    console.log('[PROBLEMS] Calling lazy test case bootstrapper...');
    const compileResult = await ensureTestCasesExist(problemId, client);

    await client.query('COMMIT');

    // 4. Clear Redis problem lists caches
    await delCache('problems_list');

    console.log(`[PROBLEMS] Problem "${title}" created successfully! Cached test cases count: ${compileResult.count}`);
    return res.status(201).json({
      message: 'Problem registered and 100 verified test cases compiled.',
      problemId
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[PROBLEMS ERROR] Failed to register new problem:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(`Inputs - Title: ${title}, Difficulty: ${difficulty}`);
    console.error(error.stack);
    return res.status(500).json({ error: error.message || 'Failed to create problem and edge test cases.' });
  } finally {
    client.release();
  }
};

module.exports = {
  getProblems,
  getProblemById,
  createProblem
};
