/**
 * Parse LeetCode-style example_text blocks into runnable stdin/stdout pairs.
 */

const parseExampleText = (exampleText) => {
  if (!exampleText || typeof exampleText !== 'string') {
    return null;
  }

  const inputMatch = exampleText.match(/Input:\s*([\s\S]*?)(?=\nOutput:|\nExplanation:|$)/i);
  const outputMatch = exampleText.match(/Output:\s*([\s\S]*?)(?=\nExplanation:|$)/i);

  if (!inputMatch && !outputMatch) {
    return null;
  }

  return {
    inputRaw: inputMatch ? inputMatch[1].trim() : '',
    expectedOutput: outputMatch ? extractPrimaryOutput(outputMatch[1]) : ''
  };
};

/** LeetCode outputs often include extra detail: "2, nums = [1,2,_]" — keep only the answer. */
const extractPrimaryOutput = (outputStr) => {
  const trimmed = (outputStr || '').trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('[')) {
    const arrayMatch = trimmed.match(/^(\[[^\]]*\])/);
    if (arrayMatch) return arrayMatch[1];
  }

  if (trimmed.startsWith('"') || trimmed.startsWith("'")) {
    const strMatch = trimmed.match(/^("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/);
    if (strMatch) return strMatch[1];
  }

  return trimmed.split(',')[0].trim();
};

/**
 * Convert LeetCode-style assignment input (e.g. "nums = [1,2], target = 3") to stdin.
 */
const leetcodeInputToStdin = (inputRaw) => {
  if (!inputRaw) return '';

  if (!inputRaw.includes('=')) {
    return inputRaw.trim();
  }

  const values = [];
  const regex = /(\w+)\s*=\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\[[^\]]*\]|[^\s,]+)/g;
  let match;

  while ((match = regex.exec(inputRaw)) !== null) {
    let val = match[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    values.push(val);
  }

  if (values.length === 0) {
    return inputRaw.trim();
  }

  return values.join(' ').trim();
};

const normalizeExamples = (examples) => {
  if (!examples) return [];
  if (typeof examples === 'string') {
    try {
      return JSON.parse(examples);
    } catch {
      return [];
    }
  }
  return Array.isArray(examples) ? examples : [];
};

const parseExamplesToTestCases = (examples, limit = 5) => {
  const normalized = normalizeExamples(examples);
  const testCases = [];

  for (let i = 0; i < Math.min(normalized.length, limit); i++) {
    const ex = normalized[i];
    const parsed = parseExampleText(ex.example_text || '');
    if (!parsed || !parsed.inputRaw) continue;

    const stdin = leetcodeInputToStdin(parsed.inputRaw);
    const expected = parsed.expectedOutput
      ? parsed.expectedOutput.trim() + '\n'
      : '\n';

    testCases.push({
      id: i + 1,
      input: stdin,
      expected_output: expected,
      example_num: ex.example_num || i + 1
    });
  }

  return testCases;
};

/**
 * Flexible output comparison for example-derived expected values.
 */
const outputsMatch = (actual, expected) => {
  const a = (actual || '').trim().replace(/\r\n/g, '\n');
  const e = (expected || '').trim().replace(/\r\n/g, '\n');

  if (a === e) return true;

  const aNorm = a.replace(/\s+/g, ' ').trim();
  const eNorm = e.replace(/\s+/g, ' ').trim();
  if (aNorm === eNorm) return true;

  // [0,1] vs 0 1 — normalize both sides
  const normalizeArrayStyle = (s) =>
    s.replace(/^\[|\]$/g, '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();

  const eArray = normalizeArrayStyle(eNorm);
  const aArray = normalizeArrayStyle(aNorm);
  if (aNorm === eArray || aArray === eNorm || aArray === eArray) return true;

  // Boolean
  if (aNorm.toLowerCase() === eNorm.toLowerCase()) return true;

  // Numeric tolerance
  const aNum = parseFloat(aNorm);
  const eNum = parseFloat(eNorm);
  if (!Number.isNaN(aNum) && !Number.isNaN(eNum) && Math.abs(aNum - eNum) < 1e-4) {
    return true;
  }

  return false;
};

module.exports = {
  parseExampleText,
  extractPrimaryOutput,
  leetcodeInputToStdin,
  normalizeExamples,
  parseExamplesToTestCases,
  outputsMatch
};
