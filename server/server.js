// server/index.js
require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const { Server } = require('socket.io');
const { setupSocket } = require('./socket');
const { startCleanupWorker } = require('./workers/cleanupDeletedAccounts');

// FIX: validate required env at boot
const REQUIRED_ENV = [
  'MONGODB_URI', 'JWT_SECRET', 'FRONTEND_URL',
  'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
];
for (const k of REQUIRED_ENV) {
  if (!process.env[k]) {
    console.error(`❌ Missing required env: ${k}`);
    process.exit(1);
  }
}

const app = express();
const server = http.createServer(app);

// FIX: multi-origin CORS
const allowedOrigins = [
  'https://nexora.riseuptech.com.np',
  ...(process.env.FRONTEND_URL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
];

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // Postman/mobile
      if (allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

const io = new Server(server, {
  cors: {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  },
});
setupSocket(io);
app.set('io', io);

app.use(helmet({
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
}));
app.use(express.json({ limit: '1mb' }));

// FIX: rate-limit auth + OTP endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 30 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV !== 'production' && req.method === 'OPTIONS',
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
});
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 5 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests. Try again in a few minutes.' },
});

app.get('/', (_req, res) => res.json({ ok: true, service: 'Nexora API' }));

app.use('/api/auth/request-otp', otpLimiter);
app.use('/api/auth/account/deletion-otp', otpLimiter);
app.use('/api/auth/account/delete', authLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/google', authLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/social', require('./routes/social'));
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api/events', require('./routes/events'));
app.use('/api/nexon-ai', require('./routes/nexonAi'));
app.use('/api/wallet', require('./routes/wallet'));

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => {
  console.error(err);
  // FIX: handle Mongoose validation/cast separately
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
if (process.env.VERCEL) {
  connectDB()
    .then(() => startCleanupWorker())
    .catch((err) => console.error('❌ DB connection failed:', err.message));
  module.exports = app;
} else {
  connectDB()
    .then(() => {
      startCleanupWorker();
      server.listen(PORT, () => console.log(`🚀 API on http://localhost:${PORT}`));
    })
    .catch((err) => {
      console.error('❌ DB connection failed:', err.message);
      process.exit(1);
    });
}