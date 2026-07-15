const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString || connectionString.includes('REPLACE_WITH_YOUR_POSTGRESQL_CONNECTION_STRING')) {
  console.warn('[WARN] DATABASE_URL is not set or contains default placeholders. PostgreSQL operations will fail until updated.');
}

const pool = new Pool({
  connectionString: connectionString && !connectionString.includes('REPLACE_WITH_YOUR_POSTGRESQL_CONNECTION_STRING') ? connectionString : undefined,
});

// Detailed log on database pool error
pool.on('error', (err) => {
  console.error('[DATABASE ERROR] Unexpected error on idle client in connection pool:', err.name, '-', err.message);
  console.error(err.stack);
});

// Bootstrapping function to create database schemas if they do not exist
const initDB = async () => {
  const client = await pool.connect();
  try {
    console.log('[DATABASE] Starting schema check and table bootstrap...');
    
    // 1. Users Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'user',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Ensure role column exists for backward compatibility
    await client.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT \'user\';');
    
    // 2. Problems Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS problems (
        id SERIAL PRIMARY KEY,
        title VARCHAR(150) NOT NULL,
        description TEXT NOT NULL,
        difficulty VARCHAR(10) CHECK (difficulty IN ('Easy', 'Medium', 'Hard')) NOT NULL,
        actual_solution TEXT NOT NULL,
        actual_solution_language VARCHAR(30) NOT NULL,
        time_limit FLOAT DEFAULT 2.0,
        memory_limit FLOAT DEFAULT 256.0,
        tags VARCHAR(255) DEFAULT '',
        hints JSONB DEFAULT '[]'::jsonb,
        topics JSONB DEFAULT '[]'::jsonb,
        constraints JSONB DEFAULT '[]'::jsonb,
        examples JSONB DEFAULT '[]'::jsonb,
        follow_ups JSONB DEFAULT '[]'::jsonb,
        code_snippets JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Ensure tags and all new JSONB columns exist for backward compatibility
    await client.query('ALTER TABLE problems ADD COLUMN IF NOT EXISTS tags VARCHAR(255) DEFAULT \'\';');
    await client.query('ALTER TABLE problems ADD COLUMN IF NOT EXISTS hints JSONB DEFAULT \'[]\'::jsonb;');
    await client.query('ALTER TABLE problems ADD COLUMN IF NOT EXISTS topics JSONB DEFAULT \'[]\'::jsonb;');
    await client.query('ALTER TABLE problems ADD COLUMN IF NOT EXISTS constraints JSONB DEFAULT \'[]\'::jsonb;');
    await client.query('ALTER TABLE problems ADD COLUMN IF NOT EXISTS examples JSONB DEFAULT \'[]\'::jsonb;');
    await client.query('ALTER TABLE problems ADD COLUMN IF NOT EXISTS follow_ups JSONB DEFAULT \'[]\'::jsonb;');
    await client.query('ALTER TABLE problems ADD COLUMN IF NOT EXISTS code_snippets JSONB DEFAULT \'{}\'::jsonb;');
    await client.query('ALTER TABLE problems ADD COLUMN IF NOT EXISTS driver_codes JSONB DEFAULT \'{}\'::jsonb;');
    
    // 3. TestCases Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS test_cases (
        id SERIAL PRIMARY KEY,
        problem_id INT REFERENCES problems(id) ON DELETE CASCADE,
        input TEXT NOT NULL,
        expected_output TEXT NOT NULL,
        is_sample BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // 4. Submissions Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS submissions (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        problem_id INT REFERENCES problems(id) ON DELETE CASCADE,
        submission_no INT NOT NULL,
        language VARCHAR(30) NOT NULL,
        code_cloudinary_url VARCHAR(255) NOT NULL,
        status VARCHAR(50) NOT NULL,
        runtime FLOAT,
        memory FLOAT,
        failed_on_test_case_no INT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_user_problem_submission UNIQUE (user_id, problem_id, submission_no)
      );
    `);
    
    console.log('[DATABASE] Table bootstrapping completed successfully.');
    
    // 5. Seed initial standard DSA problems & superadmin account
    const { seedProblems, seedSuperAdmin } = require('./seeder');
    await seedProblems(client);
    await seedSuperAdmin(client);
    
  } catch (error) {
    console.error('[DATABASE ERROR] Failed to bootstrap database tables:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  initDB
};
