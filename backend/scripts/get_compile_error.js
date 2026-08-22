const db = require('../db');
const { executeCode } = require('../services/pistonService');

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
    const result = await executeCode(userCode, 'cpp', 'horse ros', 72);
    console.log('STATUS:', result.status);
    console.log('COMPILE OUTPUT:', result.compile_output);
    console.log('STDERR:', result.stderr);
    console.log('STDOUT:', result.stdout);
  } catch (err) {
    console.error(err);
  } finally {
    db.pool.end();
  }
}
main();
