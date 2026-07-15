const adminMiddleware = (req, res, next) => {
  try {
    if (!req.user) {
      console.warn('[ADMIN MIDDLEWARE WARN] Authorization failed: No user context found.');
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      console.warn(`[ADMIN MIDDLEWARE WARN] Forbidden access: User "${req.user.username}" (role: "${req.user.role}") lacks admin privileges.`);
      return res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
    }

    next();
  } catch (error) {
    console.error('[ADMIN MIDDLEWARE ERROR] Unexpected error in authorization check:');
    console.error(error.message);
    return res.status(500).json({ error: 'Internal server authorization error.' });
  }
};

module.exports = adminMiddleware;
