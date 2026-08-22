const { executeCode } = require('../services/pistonService');

const code = `#include <iostream>
#include <string>
#include <vector>
#include <algorithm>

using namespace std;

string parseString(istream& in) {
    string s;
    char ch;
    while (in >> ch && ch != '\\"');
    if (in.eof()) return "";
    while (in.get(ch) && ch != '\\"') {
        s.push_back(ch);
    }
    return s;
}

int minDistance(string word1, string word2) {
    int m = word1.length();
    int n = word2.length();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 0; i <= m; i++) {
        dp[i][0] = i;
    }
    for (int j = 0; j <= n; j++) {
        dp[0][j] = j;
    }
    for (int i = 1; i <= m; i++) {
        for (int j = 1; j <= n; j++) {
            if (word1[i - 1] == word2[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1];
            } else {
                dp[i][j] = 1 + min({dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]});
            }
        }
    }
    return dp[m][n];
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    string word1, word2;
    while (true) {
        word1 = parseString(cin);
        if (cin.eof()) break;
        word2 = parseString(cin);
        cout << minDistance(word1, word2) << "\\n";
    }
    return 0;
}
`;

async function main() {
  try {
    const input = 'word1 = "horse", word2 = "ros"';
    const result = await executeCode(code, 'cpp', input);
    console.log('STATUS:', result.status);
    console.log('STDOUT:', JSON.stringify(result.stdout));
    console.log('STDERR:', JSON.stringify(result.stderr));
    console.log('COMPILE_OUTPUT:', JSON.stringify(result.compile_output));
  } catch (err) {
    console.error(err);
  }
}
main();
