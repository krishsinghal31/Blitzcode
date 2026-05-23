const axios = require('axios');

async function installPackage(language, version) {
  console.log(`\n[INSTALL] Starting installation of ${language} (version: ${version})...`);
  try {
    const res = await axios.post('http://localhost:2000/api/v2/packages', {
      language,
      version
    }, {
      timeout: 300000 // 5 minutes timeout since downloading runtimes might take some time
    });
    console.log(`[INSTALL] Success for ${language}:`, res.data);
  } catch (err) {
    console.error(`[INSTALL] Failed for ${language}:`, err.message, err.response ? err.response.data : '');
  }
}

async function run() {
  const packages = [
    { language: 'python', version: '3.12.0' },
    { language: 'gcc', version: '10.2.0' },
    { language: 'java', version: '15.0.2' },
    { language: 'node', version: '20.11.1' }
  ];
  
  for (const pkg of packages) {
    await installPackage(pkg.language, pkg.version);
  }
  console.log('\n[INSTALL] All package installation requests processed.');
}

run();
