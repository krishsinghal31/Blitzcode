const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
require('dotenv').config();

const jwtSecret = process.env.JWT_SECRET;

const register = async (req, res) => {
  const { username, email, password, adminKey } = req.body;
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

    // 3. Determine role based on adminKey
    const adminSecret = process.env.ADMIN_SECRET_KEY || 'admin123';
    const role = (adminKey && adminKey === adminSecret) ? 'admin' : 'user';

    // 4. Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 5. Save user to database
    const newUser = await db.query(
      'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, username, email, role, created_at',
      [username.trim(), email.trim().toLowerCase(), passwordHash, role]
    );

    const user = newUser.rows[0];
    
    // 6. Generate token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      jwtSecret,
      { expiresIn: '7d' } // Token valid for 7 days
    );

    console.log(`[AUTH] Registration successful! User ID: ${user.id}, Role: ${user.role}`);

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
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
      { id: user.id, username: user.username, role: user.role },
      jwtSecret,
      { expiresIn: '7d' }
    );

    console.log(`[AUTH] Login successful! User ID: ${user.id}, Username: "${user.username}", Role: "${user.role}"`);

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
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
      'SELECT id, username, email, role, created_at FROM users WHERE id = $1',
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

const makeAdmin = async (req, res) => {
  const { email } = req.body;
  try {
    const normalizedEmail = email?.trim().toLowerCase();
    console.log(`[SUPERADMIN] Make admin request received. Target email: "${normalizedEmail}"`);

    if (!normalizedEmail) {
      return res.status(400).json({ error: 'Please enter a user email address.' });
    }

    const userRes = await db.query(
      'SELECT id, username, role FROM users WHERE email = $1',
      [normalizedEmail]
    );

    if (userRes.rows.length === 0) {
      console.warn(`[SUPERADMIN WARN] User not found during promotion attempt: email="${normalizedEmail}"`);
      return res.status(404).json({ error: 'No user found with this email. They must sign up first.' });
    }

    const targetUser = userRes.rows[0];

    if (targetUser.role === 'superadmin') {
      return res.status(400).json({ error: 'Superadmin accounts cannot be changed via this action.' });
    }

    if (targetUser.role === 'admin') {
      return res.status(400).json({ error: 'This user is already an administrator.' });
    }

    await db.query(
      "UPDATE users SET role = 'admin' WHERE id = $1",
      [targetUser.id]
    );

    console.log(`[SUPERADMIN] User ID ${targetUser.id} ("${targetUser.username}") successfully promoted to admin!`);
    return res.status(200).json({
      message: `${targetUser.username} (${normalizedEmail}) is now an Administrator.`,
      user: { id: targetUser.id, username: targetUser.username, email: normalizedEmail, role: 'admin' }
    });
  } catch (error) {
    console.error('[SUPERADMIN ERROR] Promoting user to admin failed in controller:', error);
    return res.status(500).json({ error: 'Failed to promote user to admin.' });
  }
};

module.exports = {
  register,
  login,
  getMe,
  makeAdmin
};

