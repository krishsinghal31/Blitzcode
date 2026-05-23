const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
require('dotenv').config();

const jwtSecret = process.env.JWT_SECRET;

const register = async (req, res) => {
  const { username, email, password } = req.body;
  try {
    console.log(`[AUTH] Register request received for user: "${username}", Email: "${email}"`);

    // 1. Validation
    if (!username || !email || !password) {
      console.warn('[AUTH WARN] Registration failed: Missing required fields.');
      return res.status(400).json({ error: 'Please enter all fields (username, email, password).' });
    }

    // 2. Check if user already exists
    const existingUser = await db.query(
      'SELECT id FROM users WHERE username = $1 OR email = $2',
      [username.trim(), email.trim().toLowerCase()]
    );

    if (existingUser.rows.length > 0) {
      console.warn(`[AUTH WARN] Registration rejected: Username "${username}" or Email "${email}" is already taken.`);
      return res.status(400).json({ error: 'Username or email already exists.' });
    }

    // 3. Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 4. Save user to database
    const newUser = await db.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, created_at',
      [username.trim(), email.trim().toLowerCase(), passwordHash]
    );

    const user = newUser.rows[0];
    
    // 5. Generate token
    const token = jwt.sign(
      { id: user.id, username: user.username },
      jwtSecret,
      { expiresIn: '7d' } // Token valid for 7 days
    );

    console.log(`[AUTH] Registration successful! User ID: ${user.id}`);

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('[AUTH ERROR] Registration failed in register controller:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return res.status(500).json({ error: 'Failed to register user.' });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    console.log(`[AUTH] Login request received for email: "${email}"`);

    // 1. Validation
    if (!email || !password) {
      console.warn('[AUTH WARN] Login failed: Missing email or password.');
      return res.status(400).json({ error: 'Please enter all fields.' });
    }

    // 2. Query user by email or username (allows flexible login)
    const userRes = await db.query(
      'SELECT * FROM users WHERE email = $1 OR username = $1',
      [email.trim().toLowerCase()]
    );

    if (userRes.rows.length === 0) {
      console.warn(`[AUTH WARN] Login rejected: Invalid credentials for user identifier "${email}".`);
      return res.status(400).json({ error: 'Invalid credentials.' });
    }

    const user = userRes.rows[0];

    // 3. Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      console.warn(`[AUTH WARN] Login rejected: Incorrect password for username "${user.username}".`);
      return res.status(400).json({ error: 'Invalid credentials.' });
    }

    // 4. Generate token
    const token = jwt.sign(
      { id: user.id, username: user.username },
      jwtSecret,
      { expiresIn: '7d' }
    );

    console.log(`[AUTH] Login successful! User ID: ${user.id}, Username: "${user.username}"`);

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('[AUTH ERROR] Login failed in login controller:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return res.status(500).json({ error: 'Failed to authenticate user.' });
  }
};

const getMe = async (req, res) => {
  try {
    console.log(`[AUTH] Authenticating session user ID: ${req.user.id}`);

    const userRes = await db.query(
      'SELECT id, username, email, created_at FROM users WHERE id = $1',
      [req.user.id]
    );

    if (userRes.rows.length === 0) {
      console.warn(`[AUTH WARN] Auth session fetch failed: User ID ${req.user.id} not found in database.`);
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.status(200).json(userRes.rows[0]);
  } catch (error) {
    console.error('[AUTH ERROR] Fetching current user details failed in getMe controller:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return res.status(500).json({ error: 'Failed to fetch user credentials.' });
  }
};

module.exports = {
  register,
  login,
  getMe
};
