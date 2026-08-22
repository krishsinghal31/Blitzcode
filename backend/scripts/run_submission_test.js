const db = require('../db');
const { batchEvaluateCode } = require('../services/pistonService');

const userCode = `class Solution {
public:
    int minDistance(string word1, string word2) {
        int n = word1.size();
        int m = word2.size();
        vector<vector<int>> dp(n + 1, vector<int>(m + 1));

        for (int j = 0; j <= m; j++) dp[0][j] = j;
        for (int i = 0; i <= n; i++) dp[i][0] = i;

        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= m; j++) {

                if (word1[i - 1] == word2[j - 1]) {
                    dp[i][j] = dp[i - 1][j - 1];
                }
                else {
                    dp[i][j] = 1 + min({
                        dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]
                    });
                }
            }
        }

        return dp[n][m];
    }
};
`;

async function main() {
  try {
    const testCasesRes = await db.query(
      'SELECT id, input, expected_output FROM test_cases WHERE problem_id = 72 ORDER BY id ASC'
    );
    const testCases = testCasesRes.rows;
    
    // We will do a custom execution loop to log details for each test case
    const { executeCode } = require('../services/pistonService');
    console.log(`Running each of the ${testCases.length} cases...`);
    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const result = await executeCode(userCode, 'cpp', tc.input, 72);
      const cleanActual = result.stdout.trim().replace(/\r\n/g, '\n');
      const cleanExpected = tc.expected_output.trim().replace(/\r\n/g, '\n');
      
      if (result.status !== 'Accepted') {
        console.log(`Case #${i + 1} FAILED with status ${result.status}`);
        console.log(`  Input: ${JSON.stringify(tc.input)}`);
        console.log(`  Stderr/Compile: ${JSON.stringify(result.stderr || result.compile_output)}`);
        break;
      } else if (cleanActual !== cleanExpected) {
        console.log(`Case #${i + 1} WRONG ANSWER`);
        console.log(`  Input: ${JSON.stringify(tc.input)}`);
        console.log(`  Expected: ${JSON.stringify(cleanExpected)}`);
        console.log(`  Actual: ${JSON.stringify(cleanActual)}`);
        break;
      } else {
        console.log(`Case #${i + 1} PASSED`);
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    db.pool.end();
  }
}
main();
