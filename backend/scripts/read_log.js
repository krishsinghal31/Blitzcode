const fs = require('fs');

async function main() {
  const data = fs.readFileSync('C:\\Users\gomti\\.gemini\\antigravity\\brain\\d4948dd5-c9ca-4626-b91b-87dd0c3de79e\\.system_generated\\tasks\\task-335.log', 'utf8');
  const lines = data.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('Compilation Error') || line.includes('Passed.') || line.includes('Rejected.')) {
      console.log(`Line ${idx + 1}: ${line}`);
    }
  });
}
main();
