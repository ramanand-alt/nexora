// server/server.js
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
const Plan = require('./models/Plan');
const Pricing = require('./models/Pricing');

async function seedPlansAndPricing() {
  const plans = [
    {
      key: 'free',
      name: 'Nexora Free',
      priceMonthly: 0,
      priceYearly: 0,
      features: [
        'Feeds — like, comment, share, save',
        'Nexon AI chat',
        'Messages and stories',
        'Job and internship applications',
        'Event registration',
        'Wallet & referral rewards',
        'Notifications',
      ],
      limits: { postsPerDay: 50, applicationsPerDay: 20, promotionsPerMonth: 0, creditsMonthly: 0 },
    },
    {
      key: 'plus',
      name: 'Nexora Plus',
      priceMonthly: 299,
      priceYearly: 2999,
      features: [
        'Everything in Free',
        'Plus badge on profile',
        'Advanced profile customization',
        'Premium profile themes',
        'Profile analytics',
        'Priority support',
        'Monthly NXC credits',
      ],
      limits: { postsPerDay: 200, applicationsPerDay: 50, promotionsPerMonth: 2, creditsMonthly: 200 },
    },
    {
      key: 'premium',
      name: 'Nexora Premium',
      priceMonthly: 599,
      priceYearly: 5999,
      features: [
        'Everything in Plus',
        'Premium badge on profile',
        'Detailed analytics dashboard',
        'Exclusive themes',
        'Higher limits on all features',
        'More promotion priority',
        'Priority support',
        'Early access to new features',
      ],
      limits: { postsPerDay: 500, applicationsPerDay: 100, promotionsPerMonth: 10, creditsMonthly: 500 },
    },
  ];

  for (const plan of plans) {
    await Plan.updateOne({ key: plan.key }, { $set: plan }, { upsert: true });
  }

  const prices = [
    ['job_promotion', 'Job Promotion'],
    ['internship_promotion', 'Internship Promotion'],
    ['event_promotion', 'Event Promotion'],
    ['business_promotion', 'Business Promotion'],
    ['business_boost', 'Business Profile Boost'],
    ['profile_boost', 'User Profile Boost'],
  ];
  for (const [key, label] of prices) {
    await Pricing.updateOne(
      { key },
      {
        $setOnInsert: {
          key,
          label,
          basePricePerDay: 100,
          discountPercent: 20,
          vatPercent: 13,
          minDays: 2,
          maxDays: 30,
          active: true,
        },
      },
      { upsert: true }
    );
  }
}

const REQUIRED_ENV = [
  'MONGODB_URI', 'JWT_SECRET', 'FRONTEND_URL',
  'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
];

function validateRequiredEnv() {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

const app = express();
const isVercel = Boolean(process.env.VERCEL);
const server = isVercel ? null : http.createServer(app);

// FIX: multi-origin CORS
const allowedOrigins = [
  'https://nexora.riseuptech.com.np',
  ...(process.env.FRONTEND_URL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
];

function isAllowedOrigin(origin) {
  if (allowedOrigins.includes(origin)) return true;
  try {
    const host = new URL(origin).hostname;
    const platformDomains = [
      process.env.PLATFORM_DOMAIN || 'nexora.app',
      ...allowedOrigins.map((value) => {
        try {
          return new URL(value).hostname;
        } catch {
          return '';
        }
      }),
    ].filter(Boolean);
    return platformDomains.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // Postman/mobile
      if (isAllowedOrigin(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

let io;
if (server) {
  io = new Server(server, {
    cors: {
      origin(origin, callback) {
        if (!origin || isAllowedOrigin(origin)) return callback(null, true);
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    },
  });
  setupSocket(io);
  app.set('io', io);
}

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

let initializationPromise;

async function initializeDatabase() {
  validateRequiredEnv();
  await connectDB();
  await seedPlansAndPricing();
}

async function ensureDatabaseInitialized() {
  if (!initializationPromise) {
    initializationPromise = initializeDatabase();
  }

  try {
    await initializationPromise;
  } catch (error) {
    initializationPromise = null;
    throw error;
  }
}

app.use(async (_req, _res, next) => {
  try {
    await ensureDatabaseInitialized();
    next();
  } catch (error) {
    next(error);
  }
});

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
app.use('/api/plans', require('./routes/plans'));
app.use('/api/profile-views', require('./routes/profileViews'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/portfolio', require('./routes/portfolio'));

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
if (isVercel) {
  module.exports = app;
} else {
  ensureDatabaseInitialized()
    .then(() => {
      startCleanupWorker();
      server.listen(PORT, () => console.log(`🚀 API on http://localhost:${PORT}`));
    })
    .catch((err) => {
      console.error('❌ DB connection failed:', err.message);
      process.exit(1);
    });
}