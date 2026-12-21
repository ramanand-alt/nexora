const jwt = require('jsonwebtoken');

function signAccessToken(id) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET not configured');
  }
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function signReactivationToken(id) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET not configured');
  }
  return jwt.sign({ id, purpose: 'reactivation' }, process.env.JWT_SECRET, {
    expiresIn: '15m',
  });
}

module.exports = { signAccessToken, signReactivationToken };
