require('dotenv').config();
const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function createSystemUser() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const existing = await User.findOne({ email: 'system@nexora.app' });
  if (existing) {
    console.log('System user already exists:', existing._id);
    return;
  }

  const user = await User.create({
    name: 'Team Nexora',
    email: 'system@nexora.app',
    password: await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10),
    mobile: `system-${crypto.randomBytes(12).toString('hex')}`,
    isVerified: true,
    profileImageUrl: '/logo.png',
  });
  console.log('Created system user:', user._id);
}

createSystemUser()
  .catch((error) => {
    console.error('Failed to create system user:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  });
