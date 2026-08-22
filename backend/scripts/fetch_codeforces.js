const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const db = require('../db');
const { ensureTestCasesExist } = require('../services/testcaseService');
const { delCache } = require('../redis');
require('dotenv').config();

// Initialize Gemini API
const apiKey = process.env.GEMINI_API_KEY;
let genAI = null;
if (!apiKey || apiKey.includes('REPLACE_WITH_YOUR_GEMINI_API_KEY')) {
  console.error('[ERROR] GEMINI_API_KEY is not configured in your backend .env file.');
  process.exit(1);
} else {
  genAI = new GoogleGenerativeAI(apiKey);
}

// Helper to pause execution
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchFromCodeforces(limit = 5, category = 'implementation', minRating = 800, maxRating = 1200) {
  try {
    const response = await axios.get('https://codeforces.com/api/problemset.problems');
    if (response.data.status !== 'OK') {
      throw new Error(`Codeforces API returned status: ${response.data.status}`);
    }

    const { problems } = response.data.result;
    console.log(`[CODEFORCES FACTORY] Downloaded metadata for ${problems.length} problems total.`);

    // Filter problems by tags and rating limits
    const filtered = problems.filter(p => {
      const hasTag = p.tags.includes(category.toLowerCase());
      const hasRating = p.rating >= minRating && p.rating <= maxRating;
      return hasTag && hasRating;
    });

    console.log(`[CODEFORCES FACTORY] Found ${filtered.length} problems matching your criteria.`);

    if (filtered.length === 0) {
      console.log('[CODEFORCES FACTORY] No problems found. Try adjusting tags or rating ranges.');
      return;
    }

    // Shuffle and slice to limit size
    const selected = filtered.sort(() => 0.5 - Math.random()).slice(0, limit);
    console.log(`[CODEFORCES FACTORY] Selected ${selected.length} random problems for ingestion.`);

    const client = await db.pool.connect();
    let successCount = 0;

    try {
      for (let i = 0; i < selected.length; i++) {
        const prob = selected[i];
        const indexStr = `[Problem ${i + 1}/${selected.length}]`;
        const codeforcesTitle = `${prob.contestId}${prob.index} - ${prob.name}`;

        console.log(`\n-------------------------------------------------------------------------`);
        console.log(`${indexStr} Processing: "${codeforcesTitle}"...`);

        // Check if problem already exists by title
        const checkRes = await client.query('SELECT id FROM problems WHERE title = $1', [prob.name]);
        if (checkRes.rows.length > 0) {
          console.log(`${indexStr} Problem "${prob.name}" already exists in local DB. Skipping.`);
          continue;
        }

        // Ask Gemini to write description, golden reference solution and 3 sample test cases
        console.log(`${indexStr} Prompting Gemini to draft professional Markdown specifications...`);
        const geminiDetails = await generateProblemDetails(prob.name, prob.tags.join(', '), prob.rating);

        if (!geminiDetails) {
          console.error(`${indexStr} Gemini generation failed. Skipping problem.`);
          continue;
        }

        // Insert problem metadata into PostgreSQL database within a transaction
        await client.query('BEGIN');
        try {
          const insertRes = await client.query(
            `INSERT INTO problems 
            (title, description, difficulty, actual_solution, actual_solution_language, time_limit, memory_limit, tags) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING id`,
            [
              prob.name,
              geminiDetails.description,
              geminiDetails.difficulty,
              geminiDetails.actual_solution,
              'python',
              2.0,
              256.0,
              prob.tags.join(',')
            ]
          );

          const problemId = insertRes.rows[0].id;
          console.log(`${indexStr} Created Problem ID: ${problemId}. Seeding 3 sample test cases...`);

          // Insert the samples returned by Gemini
          for (const sample of geminiDetails.samples) {
            await client.query(
              'INSERT INTO test_cases (problem_id, input, expected_output, is_sample) VALUES ($1, $2, $3, $4)',
              [problemId, sample.input.trim(), sample.expected_output.trim() + '\n', true]
            );
          }

          await client.query('COMMIT');

          // Generate the 100 hidden edge-cases using Piston sandboxed running client
          console.log(`${indexStr} Running sandbox test case builder to pre-cache 100 edge-cases...`);
          await ensureTestCasesExist(problemId);
          console.log(`[SUCCESS] "${prob.name}" fully ingested and generated!`);
          successCount++;

          // Pause to maintain strict compliance with Gemini Free Tier RPM (6 seconds)
          if (i < selected.length - 1) {
            const delayMs = 6000;
            console.log(`[RATE LIMIT] Sleeping ${delayMs / 1000}s before next problem query...`);
            await sleep(delayMs);
          }

        } catch (dbErr) {
          await client.query('ROLLBACK');
          console.error(`${indexStr} Database transaction aborted:`, dbErr.message);
        }
      }

      // Clear Redis lists caching to refresh Dashboard & library lists
      await delCache('problems_list');
      console.log('\n=========================================================================');
      console.log(`[CODEFORCES INGESTION COMPLETE] Ingested ${successCount}/${selected.length} problems successfully.`);
      console.log('=========================================================================');

    } finally {
      client.release();
      db.pool.end();
    }

  } catch (err) {
    console.error('[CRITICAL FACTORY ERROR] Ingestion failed:', err.message);
    db.pool.end();
  }
}

async function generateProblemDetails(title, tags, rating) {
  const prompt = `You are a world-class competitive programming problem writer.
Your task is to take a Codeforces problem title, tags, and difficulty rating, and create a premium-quality DSA practice platform version of it.

Problem Details:
- Title: ${title}
- Tags: ${tags}
- Difficulty Rating: ${rating}

You MUST write:
1. A beautiful, comprehensive problem description in Markdown. It must contain:
   - A clear problem statement explaining what to do.
   - A detailed "Input Format" section.
   - A detailed "Output Format" section.
   - A "Constraints" section (e.g. standard limits: N <= 10^5, time limit 2.0s, memory limit 256MB).
2. A verified correct, clean, and highly optimized reference solution in Python 3 (Competitive Programming style, reading from sys.stdin.read or sys.stdin.readline, and writing directly to stdout using print).
3. A list of exactly 3 distinct sample test cases, each with:
   - An "input" string (stdin format)
   - An "expected_output" string (stdout format, matching the reference solution's output exactly).

Return the output as a valid JSON object matching this structure EXACTLY (do not wrap in markdown blockquotes or add extra formatting, just the raw JSON string):
{
  "description": "MARKDOWN_DESCRIPTION_HERE",
  "difficulty": "Easy", // Map rating < 1100 to Easy, 1100-1500 to Medium, >1500 to Hard
  "actual_solution": "PYTHON_CODE_HERE",
  "samples": [
    {
      "input": "sample_input_1",
      "expected_output": "sample_output_1"
    },
    ...
  ]
}`;

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
      systemInstruction: 'You must respond with only a valid JSON object. Do not include any conversational text, markdown formatting, or code block wrappers. Just output raw valid JSON.'
    });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const rawText = response.text().trim();
    const cleanJson = rawText.replace(/```json|```/g, '').trim();
    const details = JSON.parse(cleanJson);

    // Map CF rating to difficulty levels
    let difficulty = 'Easy';
    if (rating >= 1100 && rating <= 1500) {
      difficulty = 'Medium';
    } else if (rating > 1500) {
      difficulty = 'Hard';
    }
    details.difficulty = difficulty;

    return details;
  } catch (err) {
    console.error('[GEMINI FACTORY ERROR] Failed to generate problem specs:', err.message);
    return null;
  }
}

// Parse command line arguments
// Usage: node fetch_codeforces.js [limit] [tag] [minRating] [maxRating]
// Example: node fetch_codeforces.js 5 math 900 1300
const args = process.argv.slice(2);
const limit = parseInt(args[0]) || 3;
const tag = args[1] || 'implementation';
const minRating = parseInt(args[2]) || 800;
const maxRating = parseInt(args[3]) || 1200;

fetchFromCodeforces(limit, tag, minRating, maxRating);
