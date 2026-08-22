const db = require('../db');

async function main() {
  try {
    const res = await db.query('SELECT count(*) as count FROM problems');
    console.log('Total Problems in DB:', res.rows[0].count);
    
    // Check how many have driver_codes
    const res2 = await db.query('SELECT count(*) as count FROM problems WHERE driver_codes IS NOT NULL');
    console.log('Problems with driver_codes:', res2.rows[0].count);
  } catch (err) {
    console.error(err);
  } finally {
    db.pool.end();
  }
}
main();
