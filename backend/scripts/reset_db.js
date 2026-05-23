const db = require('../db');
const { delCache } = require('../redis');

async function resetDatabase() {
  console.log('=========================================================================');
  console.log('[DATABASE RESET] Initiating database wipe and rebuild...');
  console.log('=========================================================================');

  const client = await db.pool.connect();
  try {
    console.log('[DATABASE RESET] Dropping all existing tables in cascade mode...');
    await client.query('DROP TABLE IF EXISTS submissions CASCADE;');
    await client.query('DROP TABLE IF EXISTS test_cases CASCADE;');
    await client.query('DROP TABLE IF EXISTS problems CASCADE;');
    await client.query('DROP TABLE IF EXISTS users CASCADE;');
    console.log('[DATABASE RESET] Tables successfully dropped.');
    
    client.release(); // Release before bootstrapper runs
    
    // Now trigger the standard bootstrapper to rebuild everything from scratch
    console.log('[DATABASE RESET] Re-triggering database bootstrapper...');
    await db.initDB();
    
    // Clear redis cache
    await delCache('problems_list');
    
    console.log('\n=========================================================================');
    console.log('[DATABASE RESET] Database successfully reset and seeded!');
    console.log('=========================================================================');
    process.exit(0);
  } catch (error) {
    console.error('[DATABASE RESET CRITICAL ERROR] Reset failed:');
    console.error(error);
    process.exit(1);
  }
}

resetDatabase();
