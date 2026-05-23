const fs = require('fs');
const path = require('path');
const db = require('../db');
const { delCache } = require('../redis');
require('dotenv').config();

const PROBLEMS_DIR = path.join(__dirname, 'leetcode-problems', 'problems');

async function fixCustomJudge() {
  console.log('=========================================================================');
  console.log('[DATABASE FIXER] Re-parsing descriptions and separating Custom Judges...');
  console.log('=========================================================================');

  if (!fs.existsSync(PROBLEMS_DIR)) {
    console.error(`[DATABASE FIXER ERROR] Raw problem JSONs directory not found at: ${PROBLEMS_DIR}`);
    process.exit(1);
  }

  const files = fs.readdirSync(PROBLEMS_DIR).filter(file => file.endsWith('.json'));
  console.log(`[DATABASE FIXER] Found ${files.length} raw JSON files to match.`);

  const client = await db.pool.connect();
  let updatedCount = 0;
  let skippedCount = 0;

  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const filePath = path.join(PROBLEMS_DIR, file);
      const prob = JSON.parse(fs.readFileSync(filePath, 'utf8'));

      const title = prob.title ? prob.title.trim() : '';
      if (!title) continue;

      // Check if problem exists in PG database
      const pgRes = await client.query('SELECT id FROM problems WHERE title = $1', [title]);
      if (pgRes.rows.length === 0) {
        skippedCount++;
        continue;
      }

      const problemId = pgRes.rows[0].id;

      // 1. Clean description of hardcoded Leetcode noise
      let cleanDescription = prob.description ? prob.description.trim() : '';
      cleanDescription = cleanDescription
        .replace(/(?:\r?\n|^)\s*Example\s*\d+\s*:?[\s\S]*/gi, '')
        .replace(/(?:\r?\n|^)\s*Example\s*:?[\s\S]*/gi, '')
        .replace(/(?:\r?\n|^)\s*Constraints\s*:?[\s\S]*/gi, '')
        .trim();

      let examples = prob.examples || [];
      let customJudgeCode = null;

      // 2. Identify if Example 1 is actually the Custom Judge code block
      if (examples.length > 0) {
        const firstText = examples[0].example_text || '';
        // If it looks like code assertions rather than standard "Input: " / "Output: "
        if (
          firstText.includes('assert') || 
          firstText.includes('expectedNums') || 
          firstText.includes('sort(') || 
          firstText.includes('removeElement(') || 
          firstText.includes('removeDuplicates(')
        ) {
          customJudgeCode = firstText;
          // Clean examples array: slice out the Custom Judge and re-index the rest
          examples = examples.slice(1).map((ex, idx) => ({
            ...ex,
            example_num: idx + 1
          }));
          console.log(`[DATABASE FIXER] Found Custom Judge code block for: "${title}". Separating...`);
        }
      }

      // 3. Formulate pure Markdown description
      let formattedDescription = cleanDescription;
      if (customJudgeCode) {
        // Append Custom Judge cleanly under its own header
        formattedDescription += `\n\n### Custom Judge\nThe judge will test your solution with the following code:\n\`\`\`text\n${customJudgeCode.trim()}\n\`\`\``;
      }

      // 4. Update row in PostgreSQL
      await client.query(
        'UPDATE problems SET description = $1, examples = $2 WHERE id = $3',
        [
          formattedDescription.trim(),
          JSON.stringify(examples),
          problemId
        ]
      );
      updatedCount++;
    }

    // Flush Redis Cache
    await delCache('problems_list');
    
    // Also invalidate problem details caches
    const keysRes = await client.query('SELECT id FROM problems');
    for (const row of keysRes.rows) {
      await delCache(`problem_detail:${row.id}`);
    }

    console.log('\n=========================================================================');
    console.log('[DATABASE FIXER COMPLETE] DB Correction successfully finalized.');
    console.log(`- Problems Cleaned & Updated: ${updatedCount}`);
    console.log(`- Missing Problems Skipped: ${skippedCount}`);
    console.log('=========================================================================');

  } catch (err) {
    console.error('[DATABASE FIXER CRITICAL ERROR] Pipeline failed:', err);
  } finally {
    client.release();
    db.pool.end();
    process.exit(0);
  }
}

fixCustomJudge();
