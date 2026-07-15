const seedProblems = async (client) => {
  try {
    console.log('[DATABASE SEEDER] Checking if problems need to be seeded...');
    const checkRes = await client.query('SELECT COUNT(*) FROM problems');
    const problemCount = parseInt(checkRes.rows[0].count) || 0;

    if (problemCount > 0) {
      console.log(`[DATABASE SEEDER] Database already has ${problemCount} problems. Skipping seeding.`);
      return;
    }

    console.log('[DATABASE SEEDER] No problems found. Starting database seeding with standard DSA challenges...');

    const problemsData = [
      {
        title: "Two Sum",
        description: `Given an array of N integers, find the indices of the two numbers such that they add up to a specific target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

Input Format:
- First line contains two space-separated integers: N (the size of the array) and target (the sum target).
- Second line contains N space-separated integers representing the array elements.

Output Format:
- Print the 0-based indices of the two elements space-separated in ascending order.

Constraints:
- 2 <= N <= 10^4
- -10^9 <= nums[i] <= 10^9
- -10^9 <= target <= 10^9`,
        difficulty: "Easy",
        actual_solution: `import sys

def solve():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    target = int(input_data[1])
    nums = [int(x) for x in input_data[2:]]
    
    lookup = {}
    for i, num in enumerate(nums):
        diff = target - num
        if diff in lookup:
            print(f"{lookup[diff]} {i}")
            return
        lookup[num] = i

if __name__ == '__main__':
    solve()`,
        actual_solution_language: "python",
        time_limit: 2.0,
        memory_limit: 256.0,
        test_cases: [
          // Samples
          { input: "4 9\n2 7 11 15", expected_output: "0 1\n", is_sample: true },
          { input: "3 6\n3 2 4", expected_output: "1 2\n", is_sample: true },
          { input: "2 6\n3 3", expected_output: "0 1\n", is_sample: true },
          // Edge & Hidden Cases
          { input: "5 10\n1 2 3 4 8", expected_output: "1 4\n", is_sample: false },
          { input: "4 0\n-3 4 3 90", expected_output: "0 2\n", is_sample: false },
          { input: "6 100\n50 20 30 80 50 10", expected_output: "0 4\n", is_sample: false },
          { input: "3 -2\n-1 -1 5", expected_output: "0 1\n", is_sample: false },
          { input: "5 0\n0 4 3 -3 0", expected_output: "0 4\n", is_sample: false }
        ]
      },
      {
        title: "Valid Parentheses",
        description: `Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.

Input Format:
- A single line containing the string s.

Output Format:
- Print "true" if the parentheses are valid, otherwise print "false".

Constraints:
- 1 <= s.length <= 10^4
- s consists of parentheses characters only: '()[]{}'`,
        difficulty: "Easy",
        actual_solution: `import sys

def solve():
    s = sys.stdin.read().strip()
    if not s:
        print("true")
        return
        
    stack = []
    mapping = {")": "(", "}": "{", "]": "["}
    
    for char in s:
        if char in mapping:
            top_element = stack.pop() if stack else '#'
            if mapping[char] != top_element:
                print("false")
                return
        else:
            stack.append(char)
            
    print("true" if not stack else "false")

if __name__ == '__main__':
    solve()`,
        actual_solution_language: "python",
        time_limit: 2.0,
        memory_limit: 256.0,
        test_cases: [
          // Samples
          { input: "()", expected_output: "true\n", is_sample: true },
          { input: "()[]{}", expected_output: "true\n", is_sample: true },
          { input: "(]", expected_output: "false\n", is_sample: true },
          // Edge & Hidden Cases
          { input: "([)]", expected_output: "false\n", is_sample: false },
          { input: "{[]}", expected_output: "true\n", is_sample: false },
          { input: "(", expected_output: "false\n", is_sample: false },
          { input: "]", expected_output: "false\n", is_sample: false },
          { input: "((((((()))))))", expected_output: "true\n", is_sample: false },
          { input: "()()()()[][]{}{}{}", expected_output: "true\n", is_sample: false },
          { input: "(((((()", expected_output: "false\n", is_sample: false }
        ]
      },
      {
        title: "Container With Most Water",
        description: `Given N non-negative integers height representing vertical lines where the width of each bar is 1.

Find two lines, which, together with the x-axis forms a container, such that the container contains the most water.

Return the maximum area of water a container can store.

Input Format:
- First line contains N (the number of bars).
- Second line contains N space-separated integers representing the height array.

Output Format:
- Print a single integer representing the maximum water container area.

Constraints:
- 2 <= N <= 10^5
- 0 <= height[i] <= 10^4`,
        difficulty: "Medium",
        actual_solution: `import sys

def solve():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    height = [int(x) for x in input_data[1:]]
    
    left = 0
    right = n - 1
    max_water = 0
    
    while left < right:
        width = right - left
        h = min(height[left], height[right])
        max_water = max(max_water, width * h)
        if height[left] < height[right]:
            left += 1
        else:
            right -= 1
            
    print(max_water)

if __name__ == '__main__':
    solve()`,
        actual_solution_language: "python",
        time_limit: 2.0,
        memory_limit: 256.0,
        test_cases: [
          // Samples
          { input: "9\n1 8 6 2 5 4 8 3 7", expected_output: "49\n", is_sample: true },
          { input: "2\n1 1", expected_output: "1\n", is_sample: true },
          // Edge & Hidden Cases
          { input: "5\n4 3 2 1 4", expected_output: "16\n", is_sample: false },
          { input: "4\n1 2 1 1", expected_output: "3\n", is_sample: false },
          { input: "10\n1 1 1 1 1 1 1 1 1 1", expected_output: "9\n", is_sample: false },
          { input: "6\n10 1 1 1 1 10", expected_output: "50\n", is_sample: false },
          { input: "5\n0 10 0 10 0", expected_output: "20\n", is_sample: false }
        ]
      }
    ];

    for (const prob of problemsData) {
      console.log(`[DATABASE SEEDER] Seeding problem: "${prob.title}"...`);
      
      // Assign tags dynamically for standard DSA questions
      let tags = "";
      if (prob.title === "Two Sum") tags = "array,hash-table";
      else if (prob.title === "Valid Parentheses") tags = "stack,strings";
      else if (prob.title === "Container With Most Water") tags = "array,two-pointers,greedy";

      const probRes = await client.query(
        `INSERT INTO problems 
        (title, description, difficulty, actual_solution, actual_solution_language, time_limit, memory_limit, tags) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
        RETURNING id`,
        [
          prob.title, 
          prob.description, 
          prob.difficulty, 
          prob.actual_solution, 
          prob.actual_solution_language, 
          prob.time_limit, 
          prob.memory_limit,
          tags
        ]
      );
      const problemId = probRes.rows[0].id;

      for (const tc of prob.test_cases) {
        await client.query(
          `INSERT INTO test_cases (problem_id, input, expected_output, is_sample) 
          VALUES ($1, $2, $3, $4)`,
          [problemId, tc.input, tc.expected_output, tc.is_sample]
        );
      }
    }

    console.log('[DATABASE SEEDER] Problems database seeding completed successfully.');
  } catch (error) {
    console.error('[DATABASE SEEDER ERROR] Failed to seed database problems:');
    console.error(error);
  }
};

const seedSuperAdmin = async (client) => {
  const bcrypt = require('bcryptjs');
  try {
    const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SUPERADMIN_PASSWORD;
    const username = process.env.SUPERADMIN_USERNAME?.trim() || 'superadmin';

    if (!email || !password) {
      console.warn('[DATABASE SEEDER] SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD must be set in .env. Skipping superadmin sync.');
      return;
    }

    console.log('[DATABASE SEEDER] Syncing superadmin account from .env...');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const byEmail = await client.query('SELECT id, role FROM users WHERE email = $1', [email]);

    if (byEmail.rows.length > 0) {
      const userId = byEmail.rows[0].id;
      await client.query("UPDATE users SET role = 'user' WHERE role = 'superadmin' AND id != $1", [userId]);
      await client.query(
        "UPDATE users SET role = 'superadmin', password_hash = $1 WHERE id = $2",
        [passwordHash, userId]
      );
      console.log(`[DATABASE SEEDER] User ${email} synced as superadmin from .env.`);
      return;
    }

    const existingSuper = await client.query("SELECT id FROM users WHERE role = 'superadmin' LIMIT 1");
    if (existingSuper.rows.length > 0) {
      await client.query(
        'UPDATE users SET email = $1, password_hash = $2 WHERE id = $3',
        [email, passwordHash, existingSuper.rows[0].id]
      );
      console.log(`[DATABASE SEEDER] Superadmin account updated to ${email} from .env.`);
      return;
    }

    await client.query(
      'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      [username, email, passwordHash, 'superadmin']
    );
    console.log(`[DATABASE SEEDER] Superadmin account created (${email}).`);
  } catch (error) {
    console.error('[DATABASE SEEDER ERROR] Failed to sync superadmin account:', error);
  }
};

module.exports = {
  seedProblems,
  seedSuperAdmin
};

