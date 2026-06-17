// Auth Portal — Express server entry point.
require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const { verifyConnection } = require('./config/db');
const { verifyTransport } = require('./utils/email');
const { COUNTRIES } = require('./utils/phoneRules');
const authRoutes = require('./routes/auth.routes');
const profileRoutes = require('./routes/profile.routes');
const usersRoutes = require('./routes/users.routes');
const { notFound, errorHandler } = require('./middleware/error.middleware');

const app = express();
const PORT = process.env.PORT || 5000;

// ---- Security & core middleware ----
app.use(helmet());

// CORS — allow the configured frontend origin and send/receive cookies.
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://127.0.0.1:5500',
  'http://localhost:5500',
  'http://127.0.0.1:5500',
];
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools (no origin) and whitelisted origins.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ---- Health & meta ----
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Auth Portal API is running' });
});

// Public list of supported countries for the frontend dropdown.
app.get('/api/countries', (req, res) => {
  res.json({ success: true, countries: COUNTRIES });
});

// ---- API routes ----
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/users', usersRoutes);

// ---- 404 + error handling ----
app.use(notFound);
app.use(errorHandler);

// ---- Start ----
async function start() {
  try {
    await verifyConnection();
  } catch (err) {
    console.error('\n[startup] Could not connect to MySQL. Check your .env DB settings.');
    console.error(`[startup] ${err.message}\n`);
    // Exit so the developer notices the DB problem immediately.
    process.exit(1);
  }

  // Non-fatal: report whether email sending is ready (or running in dev mode).
  await verifyTransport();

  app.listen(PORT, () => {
    console.log(`[server] Auth Portal API running at http://localhost:${PORT}`);
    console.log(`[server] Allowed frontend origin: ${process.env.FRONTEND_URL || 'http://127.0.0.1:5500'}`);
  });
}

start();
