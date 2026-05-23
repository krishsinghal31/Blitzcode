const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { initDB, pool } = require('./db');
const { connectRedis, isCacheOnline } = require('./redis');

// Import routes
const authRoutes = require('./routes/authRoutes');
const problemRoutes = require('./routes/problemRoutes');
const submissionRoutes = require('./routes/submissionRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable cross-origin resource sharing and JSON body parser
app.use(cors());
app.use(express.json());

// Root Health & System Diagnostics route
app.get('/api/health', async (req, res) => {
  console.log('[SYSTEM] Health check pinged...');
  let pgStatus = 'Offline';
  let redisStatus = 'Offline';

  try {
    const dbTest = await pool.query('SELECT NOW()');
    if (dbTest.rows.length > 0) pgStatus = 'Online';
  } catch (error) {
    console.error('[HEALTH CHECK ERROR] PostgreSQL is unreachable:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
  }

  if (isCacheOnline()) {
    redisStatus = 'Online';
  }

  const systemStatus = pgStatus === 'Online' ? 'Healthy' : 'Degraded';

  return res.status(pgStatus === 'Online' ? 200 : 500).json({
    status: systemStatus,
    timestamp: new Date(),
    services: {
      postgresql: pgStatus,
      redis: redisStatus
    }
  });
});

// Bind API Routing
app.use('/api/auth', authRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/submissions', submissionRoutes);

// Catch-all route for unmatched endpoints
app.use('*', (req, res) => {
  console.warn(`[SYSTEM WARN] 404 Route Not Found: ${req.method} ${req.originalUrl}`);
  return res.status(404).json({ error: 'Endpoint not found.' });
});

// =========================================================================
// Global Error Handler Middleware
// =========================================================================
// Logs any uncaught exceptions directly to the console with detailed diagnostics.
app.use((err, req, res, next) => {
  console.error('=========================================================================');
  console.error('[UNCAUGHT SYSTEM EXCEPTION IN EXPRESS]');
  console.error(`Timestamp: ${new Date().toISOString()}`);
  console.error(`Route: [${req.method}] ${req.originalUrl}`);
  console.error(`Headers: ${JSON.stringify(req.headers)}`);
  console.error(`Body: ${JSON.stringify(req.body)}`);
  console.error(`Error Type: ${err.name}`);
  console.error(`Message: ${err.message}`);
  console.error('Stack Trace:');
  console.error(err.stack);
  console.error('=========================================================================');
  
  return res.status(500).json({
    error: 'An internal server error occurred.',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Startup Routine
const startServer = async () => {
  try {
    console.log('[SYSTEM] Starting BlitzCode server initializing routine...');
    
    // 1. Setup PostgreSQL tables
    await initDB();
    
    // 2. Setup Redis Cache
    await connectRedis();

    // 3. Start listening on configured PORT
    app.listen(PORT, () => {
      console.log(`[SYSTEM] BlitzCode Express backend is actively listening on port ${PORT}.`);
    });
  } catch (error) {
    console.error('[SYSTEM SHUTDOWN ERROR] Server startup routine failed to initialize:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
};

startServer();
