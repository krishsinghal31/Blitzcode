const { Client } = require('pg');

const cppDriver = `#include <iostream>
#include <string>
#include <vector>
#include <algorithm>
using namespace std;

string parseString(string s) {
    s.erase(remove(s.begin(), s.end(), '\\r'), s.end());
    s.erase(remove(s.begin(), s.end(), '\\n'), s.end());
    if (s.length() >= 2 && s.front() == '"' && s.back() == '"') {
        return s.substr(1, s.length() - 2);
    }
    return s;
}

int main() {
    std::ios_base::sync_with_stdio(false);
    std::cin.tie(NULL);
    string input;
    if (std::getline(std::cin, input)) {
        input = parseString(input);
        Solution solution;
        string result = solution.longestPalindrome(input);
        std::cout << "\\"" << result << "\\"" << std::endl;
    }
    return 0;
}`;

const pythonDriver = `import sys
import json

def main():
    try:
        data = sys.stdin.read().strip()
        if not data:
            return
        if data.startswith('"') and data.endswith('"'):
            s = json.loads(data)
        else:
            s = data
        solution = Solution()
        result = solution.longestPalindrome(s)
        print(json.dumps(result))
    except Exception as e:
        pass

if __name__ == "__main__":
    main()`;

const jsDriver = `const fs = require('fs');

try {
    const input = fs.readFileSync(0, 'utf-8').trim();
    if (input) {
        let s = input;
        if (s.startsWith('"') && s.endsWith('"')) {
            s = JSON.parse(s);
        }
        const solution = new Solution();
        const result = solution.longestPalindrome(s);
        console.log(JSON.stringify(result));
    }
} catch (e) {}`;

const javaDriver = `import java.io.BufferedReader;
import java.io.InputStreamReader;

public class Main {
    private static String parseString(String s) {
        s = s.trim();
        if (s.startsWith("\\"") && s.endsWith("\\"") && s.length() >= 2) {
            s = s.substring(1, s.length() - 1);
        }
        return s;
    }

    public static void main(String[] args) {
        try {
            BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line);
            }
            String input = sb.toString().trim();
            if (input.isEmpty()) return;
            input = parseString(input);
            Solution solution = new Solution();
            String result = solution.longestPalindrome(input);
            System.out.println("\\"" + result + "\\"");
        } catch (Exception e) {}
    }
}`;

async function run() {
  const client = new Client({
    connectionString: 'postgresql://postgres:postgre@localhost:5432/blitzcode'
  });
  
  await client.connect();
  
  const drivers = {
    cpp: cppDriver,
    python: pythonDriver,
    javascript: jsDriver,
    java: javaDriver
  };
  
  const res = await client.query(
    "UPDATE problems SET driver_codes = $1 WHERE id = 7 RETURNING title",
    [JSON.stringify(drivers)]
  );
  
  console.log("Updated drivers for problem:", res.rows[0].title);
  
  await client.end();
}

run().catch(console.error);
