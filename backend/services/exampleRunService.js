const db = require('../db');
const { parseExamplesToTestCases, normalizeExamples } = require('../utils/exampleParser');
const { executeCode } = require('./pistonService');

const activeSyncs = new Map();

const isPlaceholderSolution = (solution) =>
  !solution ||
  solution.startsWith('# placeholder') ||
  solution.startsWith('// placeholder');

/**
 * Build test cases for Run Code from problem examples (what the user sees in the UI).
 */
const getRunTestCases = async (problemId) => {
  const problemRes = await db.query('SELECT examples FROM problems WHERE id = $1', [problemId]);
  if (problemRes.rows.length === 0) return [];

  const examples = problemRes.rows[0].examples;
  const parsed = parseExamplesToTestCases(examples, 5);
  if (parsed.length > 0) return parsed;

  // Fallback to cached DB samples when examples JSON is empty
  const samplesRes = await db.query(
    'SELECT id, input, expected_output FROM test_cases WHERE problem_id = $1 AND is_sample = TRUE ORDER BY id ASC LIMIT 5',
    [problemId]
  );
  return samplesRes.rows;
};

/**
 * Resolve canonical expected outputs by running the reference solution.
 * Ensures Run checks match what correct code actually prints (not LeetCode display text).
 */
const resolveRunTestCases = async (problemId, testCases, problem) => {
  if (!testCases.length) return testCases;

  const { actual_solution, actual_solution_language } = problem;
  if (isPlaceholderSolution(actual_solution)) {
    return testCases;
  }

  const resolved = await Promise.all(
    testCases.map(async (tc, index) => {
      try {
        const refResult = await executeCode(
          actual_solution,
          actual_solution_language,
          tc.input,
          problemId
        );

        if (refResult.status === 'Accepted') {
          return {
            ...tc,
            id: tc.id ?? index + 1,
            expected_output: refResult.stdout.trim() + '\n'
          };
        }
      } catch {
        // Fall back to parsed expected output
      }

      return { ...tc, id: tc.id ?? index + 1 };
    })
  );

  return resolved.filter((tc) => tc.input && tc.expected_output);
};

/**
 * Full pipeline: parse examples → resolve via reference solution.
 */
const prepareRunTestCases = async (problemId, problem) => {
  const rawCases = await getRunTestCases(problemId);
  return resolveRunTestCases(problemId, rawCases, problem);
};

/**
 * Background: sync parsed examples into sample test_cases using reference solution for accurate outputs.
 */
const syncExamplesToSampleTestCases = async (problemId) => {
  if (activeSyncs.has(problemId)) {
    return activeSyncs.get(problemId);
  }

  const syncPromise = (async () => {
    try {
      const existing = await db.query(
        'SELECT COUNT(*) FROM test_cases WHERE problem_id = $1 AND is_sample = TRUE',
        [problemId]
      );
      if (parseInt(existing.rows[0].count) > 0) return;

      const problemRes = await db.query(
        'SELECT examples, actual_solution, actual_solution_language FROM problems WHERE id = $1',
        [problemId]
      );
      if (problemRes.rows.length === 0) return;

      const { examples, actual_solution, actual_solution_language } = problemRes.rows[0];
      if (normalizeExamples(examples).length === 0) return;

      const parsedCases = await resolveRunTestCases(
        problemId,
        parseExamplesToTestCases(examples, 5),
        { actual_solution, actual_solution_language }
      );

      for (const tc of parsedCases) {
        await db.query(
          'INSERT INTO test_cases (problem_id, input, expected_output, is_sample) VALUES ($1, $2, $3, $4)',
          [problemId, tc.input, tc.expected_output, true]
        );
      }

      console.log(`[EXAMPLE SYNC] Cached ${parsedCases.length} sample test cases for Problem ID ${problemId}.`);
    } catch (err) {
      console.error(`[EXAMPLE SYNC ERROR] Problem ID ${problemId}:`, err.message);
    } finally {
      activeSyncs.delete(problemId);
    }
  })();

  activeSyncs.set(problemId, syncPromise);
  return syncPromise;
};

/**
 * Fire-and-forget: sync examples + generate hidden test cases via Groq without blocking.
 */
const scheduleBackgroundTestCaseGeneration = (problemId) => {
  const { ensureTestCasesExist } = require('./testcaseService');

  syncExamplesToSampleTestCases(problemId).catch((err) => {
    console.error(`[BACKGROUND] Example sync failed for Problem ID ${problemId}:`, err.message);
  });

  ensureTestCasesExist(problemId).catch((err) => {
    console.error(`[BACKGROUND] Hidden test case generation failed for Problem ID ${problemId}:`, err.message);
  });
};

module.exports = {
  getRunTestCases,
  resolveRunTestCases,
  prepareRunTestCases,
  syncExamplesToSampleTestCases,
  scheduleBackgroundTestCaseGeneration
};
