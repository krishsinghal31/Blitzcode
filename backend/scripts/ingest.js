const fs = require('fs');
const path = require('path');
const db = require('../db');
const { ensureTestCasesExist } = require('../services/testcaseService');
const { delCache } = require('../redis');

// Helper to pause execution for a given number of milliseconds
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runIngestion() {
  console.log('=========================================================================');
  console.log('[INGESTION PIPELINE] Starting batch DSA problems ingestion & pre-generation...');
  console.log(`[INGESTION PIPELINE] Timestamp: ${new Date().toISOString()}`);
  console.log('=========================================================================');

  const datasetPath = path.join(__dirname, 'problems_dataset.json');
  if (!fs.existsSync(datasetPath)) {
    console.error(`[ERROR] Dataset file not found at: ${datasetPath}`);
    process.exit(1);
  }

  // Load the problem objects
  const problems = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
  console.log(`[INGESTION PIPELINE] Loaded ${problems.length} problems from dataset file.`);

  // 1. Ensure DB pool is ready
  const client = await db.pool.connect();
  let successCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  try {
    for (let i = 0; i < problems.length; i++) {
      const prob = problems[i];
      const indexStr = `[${i + 1}/${problems.length}]`;
      
      console.log(`\n-------------------------------------------------------------------------`);
      console.log(`${indexStr} Processing problem: "${prob.title}"...`);

      // 2. Check if problem already exists in DB
      const existCheck = await client.query(
        'SELECT id FROM problems WHERE title = $1',
        [prob.title.trim()]
      );

      let problemId;
      if (existCheck.rows.length > 0) {
        problemId = existCheck.rows[0].id;
        console.log(`${indexStr} Problem already exists with ID: ${problemId}. Checking if test cases exist...`);
      } else {
        // 3. Insert problem metadata into PostgreSQL
        await client.query('BEGIN');
        try {
          const insertRes = await client.query(
            `INSERT INTO problems 
            (title, description, difficulty, actual_solution, actual_solution_language, time_limit, memory_limit, tags) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING id`,
            [
              prob.title.trim(),
              prob.description.trim(),
              prob.difficulty,
              prob.actual_solution,
              prob.actual_solution_language.toLowerCase().trim(),
              prob.time_limit || 2.0,
              prob.memory_limit || 256.0,
              prob.tags ? prob.tags.trim() : ''
            ]
          );
          problemId = insertRes.rows[0].id;
          console.log(`${indexStr} Inserted metadata. New Problem ID: ${problemId}`);

          // 4. Insert sample test cases provided in the JSON file
          if (prob.samples && Array.isArray(prob.samples)) {
            for (const sample of prob.samples) {
              await client.query(
                'INSERT INTO test_cases (problem_id, input, expected_output, is_sample) VALUES ($1, $2, $3, $4)',
                [problemId, sample.input, sample.expected_output, true]
              );
            }
            console.log(`${indexStr} Pre-seeded ${prob.samples.length} sample test cases.`);
          }
          await client.query('COMMIT');
        } catch (dbErr) {
          await client.query('ROLLBACK');
          throw dbErr;
        }
      }

      // 5. Query if we have hidden/edge cases pre-compiled already
      const checkCases = await client.query(
        'SELECT COUNT(*) FROM test_cases WHERE problem_id = $1 AND is_sample = FALSE',
        [problemId]
      );
      const existingCasesCount = parseInt(checkCases.rows[0].count) || 0;

      if (existingCasesCount >= 100) {
        console.log(`${indexStr} Bypassing: Problem already has ${existingCasesCount} compiled edge test cases.`);
        skippedCount++;
        continue;
      }

      // 6. Generate and compile 100 test cases using LLM + Piston on-demand
      console.log(`${indexStr} Generating 100 edge-cases on-demand via Groq and verifying via Piston...`);
      try {
        const compileResult = await ensureTestCasesExist(problemId);
        console.log(`[SUCCESS] Pre-generated ${compileResult.count} test cases for Problem ID: ${problemId}.`);
        successCount++;

        // 7. Pause to maintain strict compliance with Free Tier Rate Limits (max 15 RPM = ~4s per call)
        // We sleep for 6 seconds here to guarantee we are safe and have buffer.
        if (i < problems.length - 1) {
          const delayMs = 6000;
          console.log(`[RATE LIMIT PROTECTION] Pausing for ${delayMs / 1000}s to maintain rate limit compliance...`);
          await sleep(delayMs);
        }
      } catch (genErr) {
        console.error(`[FAILURE] Test case generator failed for "${prob.title}":`, genErr.message);
        errorCount++;
      }
    }

    // 8. Clear Redis list cache to refresh Library with seeded data
    await delCache('problems_list');
    console.log('\n=========================================================================');
    console.log('[INGESTION COMPLETE] Batch ingestion task completed.');
    console.log(`- Pre-generated: ${successCount}`);
    console.log(`- Skipped (already generated): ${skippedCount}`);
    console.log(`- Failed: ${errorCount}`);
    console.log('=========================================================================');

  } catch (err) {
    console.error('\n[CRITICAL ERROR] Ingestion aborted due to system failure:');
    console.error(err);
  } finally {
    client.release();
    // End the db pool connection gracefully so the script terminates
    db.pool.end();
  }
}

runIngestion();
