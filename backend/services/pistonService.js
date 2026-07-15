const axios = require('axios');
const db = require('../db');
require('dotenv').config();

const STANDARD_CPP_HEADERS = `#include <bits/stdc++.h>
using namespace std;
`;

const STANDARD_JAVA_IMPORTS = `import java.util.*;
import java.io.*;
import java.math.*;
import java.text.*;
`;

const apiUrl = process.env.PISTON_API_URL || 'https://emkc.org/api/v2/piston';

if (!apiUrl || apiUrl.includes('REPLACE_WITH_YOUR_PISTON_API_URL')) {
  console.warn('[WARN] PISTON_API_URL is not set or contains default placeholders. Using fallback public URL.');
}

// Maps programmatic language keywords to Piston Language tags & safe filenames
const getPistonLangInfo = (language) => {
  const lang = language.toLowerCase().trim();
  if (lang.includes('cpp') || lang.includes('c++')) {
    return { language: 'c++', filename: 'main.cpp' };
  }
  if (lang.includes('python') || lang === 'py') {
    return { language: 'python', filename: 'main.py' };
  }
  if (lang.includes('java')) {
    return { language: 'java', filename: 'Main.java' };
  }
  if (lang.includes('javascript') || lang === 'js') {
    return { language: 'javascript', filename: 'main.js' };
  }
  return { language: 'python', filename: 'main.py' };
};

const shouldAppendDriver = (code, language) => {
  const lang = language.toLowerCase().trim();
  const codeStr = code || '';
  if (lang.includes('cpp') || lang.includes('c++')) {
    // If user's C++ code already contains its own main() function, do not append the wrapper!
    return !(/\bmain\s*\(/.test(codeStr));
  }
  if (lang.includes('python') || lang === 'py') {
    // If user's Python code contains a main block or directly handles stdin, do not append!
    const hasMain = /if\s+__name__\s*==\s*['"]__main__['"]/.test(codeStr);
    const hasInputRead = /\b(input|sys\.stdin)\b/.test(codeStr);
    return !(hasMain || hasInputRead);
  }
  if (lang.includes('java')) {
    // If user's Java code has its own public static void main method, do not append!
    return !(/\bpublic\s+static\s+void\s+main\b/.test(codeStr));
  }
  if (lang.includes('javascript') || lang === 'js') {
    // If user's JS code reads stdin or handles streams, do not append!
    const hasFsRead = /require\s*\(\s*['"]fs['"]\s*\)/.test(codeStr);
    const hasStdin = /process\.stdin/.test(codeStr);
    return !(hasFsRead || hasStdin);
  }
  return true;
};

const combineCodeAndDriver = (code, driver, language) => {
  const lang = language.toLowerCase().trim();
  if (lang.includes('cpp') || lang.includes('c++')) {
    const lines = driver.split('\n');
    const includes = [];
    const rest = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('#include') || 
          trimmed.startsWith('using namespace') || 
          trimmed.startsWith('#define') ||
          trimmed.startsWith('#pragma') ||
          trimmed.startsWith('typedef')) {
        includes.push(line);
      } else {
        rest.push(line);
      }
    }
    return includes.join('\n') + '\n\n' + code + '\n\n' + rest.join('\n');
  }

  if (lang.includes('java')) {
    const lines = driver.split('\n');
    const imports = [];
    const rest = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('import ') || trimmed.startsWith('package ')) {
        imports.push(line);
      } else {
        rest.push(line);
      }
    }
    return imports.join('\n') + '\n\n' + code + '\n\n' + rest.join('\n');
  }

  return code + '\n\n' + driver;
};

/**
 * Runs a single piece of code synchronously with specific stdin using Piston API.
 * Used for user "Run Code" checks on the Monaco Console and expected output generations.
 * 
 * @param {string} code Source code.
 * @param {string} language Programming language.
 * @param {string} stdin Standard input.
 * @param {number|null} problemId Optional problem database ID to fetch driver wrapper if DSA.
 * @returns {Promise<object>} Execution output object (stdout, stderr, compile_output, status).
 */
const executeCode = async (code, language, stdin, problemId = null) => {
  const startTime = Date.now();
  try {
    const { language: pistonLang, filename } = getPistonLangInfo(language);
    
    // Transparent wrapper harness appending for DSA problems
    let compiledCode = code;

    // Auto-prepend standard headers/imports for C++ and Java
    if (pistonLang === 'c++') {
      compiledCode = STANDARD_CPP_HEADERS + '\n' + compiledCode;
    } else if (pistonLang === 'java') {
      compiledCode = STANDARD_JAVA_IMPORTS + '\n' + compiledCode;
    }

    if (problemId) {
      const problemRes = await db.query('SELECT code_snippets, driver_codes FROM problems WHERE id = $1', [problemId]);
      if (problemRes.rows.length > 0) {
        const problem = problemRes.rows[0];
        const isDsa = problem.code_snippets && Object.keys(problem.code_snippets).length > 0;
        if (isDsa) {
          const langKey = language.toLowerCase().trim();
          let driverKey = 'python';
          if (langKey.includes('python') || langKey === 'py') driverKey = 'python';
          else if (langKey.includes('cpp') || langKey === 'c++') driverKey = 'cpp';
          else if (langKey.includes('java')) driverKey = 'java';
          else if (langKey.includes('javascript') || langKey === 'js') driverKey = 'javascript';

          const driver = problem.driver_codes?.[driverKey] || '';
          if (driver && shouldAppendDriver(code, language)) {
            console.log(`[PISTON] Found DSA problem. Appending under-the-hood ${driverKey} driver code...`);
            compiledCode = combineCodeAndDriver(compiledCode, driver, language);
          } else if (driver) {
            console.log(`[PISTON] Found DSA problem, but user code contains custom entrypoint or standard input reading. Bypassing driver wrapper.`);
          }
        }
      }
    }

    console.log(`[PISTON] Executing code (Lang: ${pistonLang}) on on-demand sandboxed engine...`);

    const payload = {
      language: pistonLang,
      version: '*', // Resolve to latest available version of language
      files: [
        {
          name: filename,
          content: compiledCode
        }
      ],
      stdin: stdin || ''
    };

    const headers = {
      'Content-Type': 'application/json'
    };

    console.log("PISTON URL:", `${apiUrl}/execute`);
    console.log("BODY:", payload);
    const response = await axios.post(`${apiUrl}/execute`, payload, { headers });
   
    const result = response.data;
    const executionTime = Date.now() - startTime;

    let compile_output = '';
    let stderr = '';
    let stdout = '';
    let status = 'Completed';

    // Parse compilation outputs if compile phase exists
    if (result.compile) {
      compile_output = result.compile.output || '';
      if (result.compile.code !== 0 || result.compile.stderr) {
        status = 'Compilation Error';
        stderr = result.compile.stderr || '';
      }
    }

    // Parse runtime outputs if compile phase succeeded
    if (status !== 'Compilation Error') {
      stdout = result.run.stdout || '';
      stderr = result.run.stderr || '';
      if (result.run.code !== 0 || result.run.stderr) {
        status = 'Runtime Error';
      } else {
        status = 'Accepted';
      }
    }

    return {
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      compile_output: compile_output.trim(),
      time: executionTime, // Elapsed request time in ms
      memory: 0, // Piston does not supply memory telemetry natively
      status
    };
  } catch (error) {
    console.error('[PISTON ERROR] Failed to execute single code submission:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(`Arguments - Language: ${language}, Stdin Length: ${stdin ? stdin.length : 0}`);
    console.error(error.stack);
    throw error;
  }
};

/**
 * Submits and evaluates a user submission in batch against all 100 stored test cases.
 * Runs chunks of parallel executions to avoid hammering public Piston API instances.
 * 
 * @param {string} code User source code.
 * @param {string} language Programming language.
 * @param {Array<object>} testCases DB test cases containing input (stdin) and expected_output (stdout).
 * @param {number|null} problemId Optional problem database ID.
 * @returns {Promise<object>} The final submission result evaluation.
 */
const batchEvaluateCode = async (code, language, testCases, problemId = null, options = {}) => {
  const { flexibleCompare = false } = options;
  const { outputsMatch } = require('../utils/exampleParser');
  try {
    console.log(`[PISTON] Batch evaluating code against ${testCases.length} test cases using chunked execution...`);

    const results = [];
    const batchSize = 10; // Control concurrency to respect API limits

    for (let i = 0; i < testCases.length; i += batchSize) {
      const chunk = testCases.slice(i, i + batchSize);
      console.log(`[PISTON] Processing parallel batch chunk ${Math.floor(i / batchSize) + 1}/${Math.ceil(testCases.length / batchSize)}...`);

      const chunkPromises = chunk.map(async (tc, index) => {
        const actualIndex = i + index;
        const execResult = await executeCode(code, language, tc.input, problemId);
        return { actualIndex, testCase: tc, execResult };
      });

      const chunkResults = await Promise.all(chunkPromises);
      results.push(...chunkResults);
    }

    // Sort results back into their original order
    results.sort((a, b) => a.actualIndex - b.actualIndex);

    let passedCount = 0;
    let firstFailedCase = null;
    let totalRuntime = 0;
    let maxMemory = 0;

    for (let i = 0; i < results.length; i++) {
      const { testCase, execResult } = results[i];
      totalRuntime += execResult.time;

      // Clean trailing whitespace and normalise line returns (\r\n -> \n)
      const cleanActual = execResult.stdout.trim().replace(/\r\n/g, '\n');
      const cleanExpected = testCase.expected_output.trim().replace(/\r\n/g, '\n');

      if (execResult.status === 'Compilation Error') {
        if (!firstFailedCase) {
          firstFailedCase = {
            index: i + 1,
            status: 'Compilation Error',
            stdin: testCase.input,
            expected: testCase.expected_output,
            actual: '',
            compile_error: execResult.compile_output,
            runtime_error: execResult.stderr
          };
        }
      } else if (execResult.status === 'Runtime Error') {
        if (!firstFailedCase) {
          firstFailedCase = {
            index: i + 1,
            status: 'Runtime Error',
            stdin: testCase.input,
            expected: testCase.expected_output,
            actual: execResult.stdout,
            compile_error: execResult.compile_output,
            runtime_error: execResult.stderr
          };
        }
      } else if (flexibleCompare ? !outputsMatch(cleanActual, cleanExpected) : cleanActual !== cleanExpected) {
        if (!firstFailedCase) {
          firstFailedCase = {
            index: i + 1,
            status: 'Wrong Answer',
            stdin: testCase.input,
            expected: testCase.expected_output,
            actual: execResult.stdout,
            compile_error: execResult.compile_output,
            runtime_error: execResult.stderr
          };
        }
      } else {
        passedCount++;
      }
    }

    const averageRuntime = passedCount > 0 ? totalRuntime / results.length : 0;

    console.log(`[PISTON] Batch analysis complete: ${passedCount}/${testCases.length} Passed.`);

    if (firstFailedCase) {
      console.log(`[PISTON] Submission Rejected. First failure on Test Case #${firstFailedCase.index}: ${firstFailedCase.status}`);
      return {
        status: firstFailedCase.status,
        passed_test_cases: passedCount,
        failed_on_test_case_no: firstFailedCase.index,
        runtime: averageRuntime,
        memory: maxMemory,
        compile_error: firstFailedCase.compile_error,
        runtime_error: firstFailedCase.runtime_error,
        sample_input: firstFailedCase.stdin,
        sample_expected: firstFailedCase.expected,
        sample_actual: firstFailedCase.actual
      };
    }

    console.log('[PISTON] Submission Accepted on all test cases!');
    return {
      status: 'Accepted',
      passed_test_cases: passedCount,
      failed_on_test_case_no: null,
      runtime: averageRuntime,
      memory: maxMemory
    };
  } catch (error) {
    console.error('[PISTON ERROR] Failed to batch evaluate code submission:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(`Arguments - Language: ${language}, Test Cases Count: ${testCases ? testCases.length : 0}`);
    console.error(error.stack);
    throw error;
  }
};

module.exports = {
  executeCode,
  batchEvaluateCode
};
