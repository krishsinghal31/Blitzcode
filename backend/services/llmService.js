const axios = require('axios');
require('dotenv').config();

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey || apiKey.includes('REPLACE_WITH_YOUR_GROQ_API_KEY')) {
  console.warn('[WARN] GROQ_API_KEY is not configured. Automated test case generation will use static fallbacks or fail.');
}

/**
 * Strips HTML tags and clean up whitespace, truncating to avoid token overflow.
 */
const cleanHtml = (html) => {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 2000); // Truncate to 2000 characters
};

/**
 * Helper to call Groq API with robust retry and error handling.
 */
const callGroqAPI = async (prompt, isJson = true) => {
  if (!apiKey || apiKey.includes('REPLACE_WITH_YOUR_GROQ_API_KEY')) {
    throw new Error('GROQ_API_KEY is not configured or contains placeholder.');
  }

  const messages = [];
  if (isJson) {
    messages.push({
      role: 'system',
      content: 'You must respond with only a valid JSON object. Do not include any conversational text, markdown formatting, or code block wrappers (like ```json). Just output raw valid JSON.'
    });
  }
  messages.push({
    role: 'user',
    content: prompt
  });

  const payload = {
    model: 'llama-3.3-70b-versatile',
    messages,
    temperature: 0.2
  };

  if (isJson) {
    payload.response_format = { type: 'json_object' };
  }

  try {
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      payload,
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 20000 // 20s timeout
      }
    );

    if (!response.data || !response.data.choices || response.data.choices.length === 0) {
      throw new Error('Empty response from Groq API.');
    }

    return response.data.choices[0].message.content.trim();
  } catch (error) {
    if (error.response) {
      console.error('[GROQ API ERROR] Response data:', JSON.stringify(error.response.data, null, 2));
      console.error('[GROQ API ERROR] Status code:', error.response.status);
    } else {
      console.error('[GROQ API ERROR] Request message:', error.message);
    }
    throw error;
  }
};

/**
 * Generates a single batch of test inputs.
 */
const generateSingleBatch = async (problemTitle, cleanDescription, correctSolution, count, batchIndex, isDsa = false) => {
  let formatInstruction = '';
  if (isDsa) {
    formatInstruction = `
CRITICAL FOR DSA PROBLEMS:
This is a LeetCode-style DSA problem.
You MUST generate each test case input in LeetCode-style format (e.g. '[1,2,3] 5' or '[1,2,3]\\n5' where arrays/vectors are bracketed and elements are comma-separated).
Do NOT use CP-style formats (like writing the size first, e.g. '3\\n1 2 3\\n5').
`;
  } else {
    formatInstruction = `
This is a standard Competitive Programming (CP) problem.
Generate standard inputs (stdin) matching the CP format expected by the reference solution.
`;
  }

  const prompt = `You are an elite competitive programming coordinator. Your task is to generate test cases for a new coding problem.
Given the problem statement and its verified correct solution code, generate exactly ${count} standard inputs (stdin) that cover all possible scenarios.
Expected output will be computed separately by running a reference solution on the inputs you provide.

Generate ONLY the INPUT portion (stdin) - do not calculate the expected output.

Title: ${problemTitle}

Description:
${cleanDescription}

Reference Solution Code:
${correctSolution}

${formatInstruction}

This is batch #${batchIndex + 1}. Generate a unique set of ${count} inputs. Cover edge cases:
1. Smallest possible bounds (empty array/string if allowed, 0, 1, negative limits).
2. Largest possible bounds (limit constraints: 10^5, large strings).
3. Sparse inputs, dense inputs, fully sorted inputs, reverse-sorted inputs.
4. Inputs with identical characters, duplicate values, extreme floats.
5. Random structures, complex tree or graph configurations represented in stdin.
6. Extreme values matching specific constraints described in the description.

You MUST respond with a valid JSON array of strings containing exactly ${count} elements, where each element is a single string representing the raw standard input (stdin) for one test case.

Return ONLY this JSON format:
{
  "test_cases": [
    "input_1",
    "input_2",
    ...
    "input_${count}"
  ]
}`;

  const MAX_RETRIES = 3;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`[LLM SERVICE] Querying Groq (Attempt ${attempt}/${MAX_RETRIES}, Batch ${batchIndex + 1}) for ${count} edge-case test inputs...`);
      const rawText = await callGroqAPI(prompt, true);
      const details = JSON.parse(rawText);
      const testCases = details.test_cases || details;

      if (!Array.isArray(testCases)) {
        throw new Error('Groq output parsed but test_cases is not a JSON array.');
      }

      return testCases;
    } catch (error) {
      console.warn(`[LLM SERVICE WARN] Groq input generation batch ${batchIndex + 1} attempt ${attempt} failed: ${error.message}`);
      if (attempt === MAX_RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
};

/**
 * Invokes the Groq API to generate exactly 100 test case inputs based on the problem description and correct solution.
 * Generates in 5 batches of 20 cases to respect output token limits and prevent malformed responses.
 * 
 * @param {string} problemTitle The title of the problem.
 * @param {string} problemDescription The detailed problem statement.
 * @param {string} correctSolution The verified actual solution in Python/C++.
 * @returns {Promise<Array<string>>} An array of exactly 100 stdin strings.
 */
const generateTestInputs = async (problemTitle, problemDescription, correctSolution, isDsa = false) => {
  const totalNeeded = 100;
  const batchSize = 20;
  const numBatches = totalNeeded / batchSize;
  const cleanDescription = cleanHtml(problemDescription);
  let allTestCases = [];

  for (let i = 0; i < numBatches; i++) {
    console.log(`[LLM SERVICE] Generating batch ${i + 1}/${numBatches} of edge-case test inputs for problem: "${problemTitle}"...`);
    const batch = await generateSingleBatch(problemTitle, cleanDescription, correctSolution, batchSize, i, isDsa);
    allTestCases = allTestCases.concat(batch);
    
    // Brief sleep to avoid rate limiting
    if (i < numBatches - 1) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  // Ensure exactly 100 cases
  if (allTestCases.length > totalNeeded) {
    allTestCases = allTestCases.slice(0, totalNeeded);
  }
  
  console.log(`[LLM SERVICE] Completed generation of all ${allTestCases.length} edge-case test inputs.`);
  return allTestCases;
};

/**
 * Generates a CP-style C++ solution and 3 sample test cases for a problem statement.
 * @param {string} problemTitle 
 * @param {string} problemDescription 
 * @returns {Promise<object>} { actual_solution, samples: [{ input, expected_output }] }
 */
const generateSolutionAndSamples = async (problemTitle, problemDescription, isDsa = false) => {
  const MAX_RETRIES = 3;
  const cleanDescription = cleanHtml(problemDescription);

  let dsaInstructions = '';
  if (isDsa) {
    dsaInstructions = `
CRITICAL FOR DSA PROBLEMS:
This is a LeetCode-style DSA problem.
The standard input (stdin) for test cases will be passed in LeetCode-style format (e.g., '[1,2,3] 5' or '[1,2,3]\\n5' where arrays are enclosed in brackets and parameters are separated by space or newline).
Your C++ reference solution MUST parse this LeetCode-style bracketed input correctly!
For example, if the input is a vector of ints and an int (like '[1,2,3] 5'), you should write a helper in your C++ code to parse the bracketed vector:
\`\`\`cpp
vector<int> parseVector(istream& in) {
    vector<int> res;
    char ch;
    while (in >> ch && ch != '[');
    if (in.peek() == ']') { in >> ch; return res; }
    int val;
    while (in >> val) {
        res.push_back(val);
        in >> ch;
        if (ch == ']') break;
    }
    return res;
}
\`\`\`
Use similar robust parsing helpers for other types (e.g. 2D arrays, strings, etc.) as needed to parse the stdin parameters before processing them.
`;
  }

  const prompt = `You are an elite competitive programming and DSA software engineer.
You are given a coding problem statement, its tags, and difficulty.
Your task is to:
1. Write a 100% correct, highly optimized, and clean reference solution in C++ (GCC). The solution MUST read all inputs from standard input (stdin) using std::cin, scanf, or std::getline, process the logic, and print the output directly to standard output (stdout) using std::cout or printf. Make sure to implement proper CP fast I/O: std::ios_base::sync_with_stdio(false); std::cin.tie(NULL);
${dsaInstructions}
2. Provide exactly 3 distinct sample test cases (inputs and expected outputs) that match your solution perfectly.

Title: ${problemTitle}
Description:
${cleanDescription}

Return the response as a valid JSON object matching this structure EXACTLY:
{
  "actual_solution": "CPP_CODE_HERE",
  "samples": [
    {
      "input": "sample_input_1",
      "expected_output": "sample_output_1"
    },
    {
      "input": "sample_input_2",
      "expected_output": "sample_output_2"
    },
    {
      "input": "sample_input_3",
      "expected_output": "sample_output_3"
    }
  ]
}`;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`[LLM SERVICE] Querying Groq (Attempt ${attempt}/${MAX_RETRIES}) for reference solution & samples: "${problemTitle}"...`);
      const rawText = await callGroqAPI(prompt, true);
      const details = JSON.parse(rawText);

      if (!details.actual_solution || !Array.isArray(details.samples)) {
        throw new Error('Groq output parsed but is missing required JSON fields.');
      }

      console.log(`[LLM SERVICE] Successfully generated CP solution and ${details.samples.length} sample cases via Groq.`);
      return details;
    } catch (error) {
      console.warn(`[LLM SERVICE WARN] Groq solution generation attempt ${attempt} failed: ${error.message}`);
      if (attempt === MAX_RETRIES) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
};

/**
 * Generates CP driver wrappers (harnesses) for Python, C++, Java, and JS based on LeetCode snippets and CP solution.
 * @param {string} problemTitle
 * @param {string} problemDescription
 * @param {object} codeSnippets
 * @param {string} cpSolution
 * @returns {Promise<object>} { python, cpp, java, javascript }
 */
const generateDriverCodes = async (problemTitle, problemDescription, codeSnippets, cpSolution) => {
  const MAX_RETRIES = 3;
  const cleanDescription = cleanHtml(problemDescription);
  const prompt = `You are an elite competitive programming and system integration engineer.
Your task is to generate driver codes (harnesses) for exactly 4 languages ("python", "cpp", "java", "javascript") to wrap a LeetCode-style class/function.

Problem Title: ${problemTitle}
Problem Description:
${cleanDescription}

The LeetCode-style class/function stubs provided to the user are:
${JSON.stringify(codeSnippets, null, 2)}

Our platform executes tests in a LeetCode-style format:
- Inputs are passed via standard input (stdin) in a LeetCode-style format (e.g., '[1,2,3] 5' or '[1,2,3]\\n5' where arrays are enclosed in brackets and parameters are separated by space or newline).
- Outputs are read from standard output (stdout).
A reference C++ solution handling this input format is:
${cpSolution}

Generate driver code for each language that:
1. Reads and parses all inputs from standard input (stdin) matching the LeetCode-style format exactly.
2. Instantiates the user's class (e.g. 'Solution') or calls the user's function.
3. Passes parsed parameters to the user's method.
4. Prints the output to standard output (stdout) matching the expected format exactly.

CRITICAL RULES for the driver code:
- DO NOT include the user's class definition (like 'class Solution' or the function stub itself) in the driver code. Assume the class/function is already defined above your code.
- Ensure that the driver code has proper imports (like 'import sys' in python, '#include <iostream>' in cpp, etc.).
- For C++, write a robust helper to parse bracketed arrays/vectors, for example:
  \`\`\`cpp
  vector<int> parseVector(istream& in) {
      vector<int> res;
      char ch;
      while (in >> ch && ch != '[');
      if (in.peek() == ']') { in >> ch; return res; }
      int val;
      while (in >> val) {
          res.push_back(val);
          in >> ch;
          if (ch == ']') break;
      }
      return res;
  }
  \`\`\`
  Or write corresponding helpers if inputs are 2D arrays, strings, etc.
- For Python, use robust parsing (like \`json.loads\` or string parsing) to parse the inputs from \`sys.stdin.read()\`.
- For Java, the class containing the main method MUST be named 'Main' (public class Main { public static void main(...) }). Assume the user's 'Solution' class is defined outside of the Main class. Read and parse bracketed/JSON-like inputs robustly.
- For Javascript, read standard input completely and parse the bracketed/JSON-like inputs robustly (e.g. using JSON.parse or regex).
- Keep the driver code extremely robust, fast, and correct.

Return the response as a valid JSON object matching this structure EXACTLY:
{
  "python": "DRIVER_CODE_HERE",
  "cpp": "DRIVER_CODE_HERE",
  "java": "DRIVER_CODE_HERE",
  "javascript": "DRIVER_CODE_HERE"
}`;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`[LLM SERVICE] Querying Groq (Attempt ${attempt}/${MAX_RETRIES}) for 4 language driver codes: "${problemTitle}"...`);
      const rawText = await callGroqAPI(prompt, true);
      const drivers = JSON.parse(rawText);

      if (!drivers.python || !drivers.cpp || !drivers.java || !drivers.javascript) {
        throw new Error('Groq output parsed but is missing some language driver fields.');
      }

      console.log(`[LLM SERVICE] Successfully generated driver codes for all 4 languages via Groq.`);
      return drivers;
    } catch (error) {
      console.warn(`[LLM SERVICE WARN] Groq driver generation attempt ${attempt} failed: ${error.message}`);
      if (attempt === MAX_RETRIES) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
};

module.exports = {
  generateTestInputs,
  generateSolutionAndSamples,
  generateDriverCodes
};
