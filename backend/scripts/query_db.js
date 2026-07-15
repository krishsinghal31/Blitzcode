const { Client } = require('pg');

async function run() {
  const client = new Client({
    connectionString: 'postgresql://postgres:postgre@localhost:5432/blitzcode'
  });
  
  await client.connect();
  
  const res = await client.query("SELECT id, title, driver_codes FROM problems WHERE id = 7");
  const row = res.rows[0];
  console.log("Title:", row.title);
  console.log("DRIVER CODES:");
  console.log("Python:\n", row.driver_codes?.python);
  console.log("Java:\n", row.driver_codes?.java);
  console.log("JS:\n", row.driver_codes?.javascript);
  console.log("C++:\n", row.driver_codes?.cpp);
  
  await client.end();
}

run().catch(console.error);
