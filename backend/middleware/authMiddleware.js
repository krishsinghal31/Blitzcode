const jwt = require('jsonwebtoken');
require('dotenv').config();

const jwtSecret = process.env.JWT_SECRET;

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.warn(`[AUTH MIDDLEWARE WARN] Unauthorized access attempt: No token provided on ${req.method} ${req.url}`);
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    
    if (!jwtSecret || jwtSecret.includes('REPLACE_WITH_A_SECURE_RANDOM_STRING')) {
      console.error('[AUTH MIDDLEWARE ERROR] JWT_SECRET is not configured properly in .env!');
      return res.status(500).json({ error: 'Internal security configuration error.' });
    }

    const decoded = jwt.verify(token, jwtSecret);
    
    // Append user details to the request object
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role || 'user'
    };

    next();
  } catch (error) {
    console.error(`[AUTH MIDDLEWARE ERROR] Authentication token verification failed on ${req.method} ${req.url}:`);
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    
    return res.status(401).json({ error: 'Access denied. Invalid or expired token.' });
  }
};

module.exports = authMiddleware;
