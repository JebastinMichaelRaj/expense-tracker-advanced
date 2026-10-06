require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const transactionRoutes = require('./routes/transactions');

// Fail early with a friendly message if the .env file is incomplete
const missing = ['MONGO_URI', 'JWT_SECRET'].filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing environment variable(s): ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
  process.exit(1);
}

const app = express();

// Render/Railway put a proxy in front of the app. Without this, rate limiting sees every user as the same IP.
app.set('trust proxy', 1);

app.use(helmet()); // sets safe HTTP security headers

// Allow only known frontend origins
const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  })
);

app.use(express.json({ limit: '10kb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// A generous general limit for the whole API (login has its own, stricter limit in routes/auth.js)
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: process.env.NODE_ENV === 'test' ? 100000 : 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please slow down' },
  })
);

app.get('/api/health', (req, res) => res.json({ success: true, message: 'API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Only start listening when run directly (so tests can import `app` without opening a port)
if (require.main === module) {
  connectDB().then(() => {
    const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    // Close cleanly when the host stops the app
    process.on('SIGTERM', () => server.close(() => process.exit(0)));
  });
}

module.exports = app;
