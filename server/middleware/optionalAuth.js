const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (token) {
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      // Invalid tokens are treated as guest requests.
    }
    if (payload?.id) {
      try {
        const user = await User.findById(payload.id).select('isBlocked isDeactivated deletionScheduledFor');
        if (user && !user.isBlocked && !user.isDeactivated && !user.deletionScheduledFor && !payload.purpose) {
          req.userId = payload.id;
        }
      } catch (err) {
        console.error('Optional authentication account check failed:', err);
        return res.status(500).json({ error: 'Could not verify account status' });
      }
    }
  }

  return next();
}

async function requireAuth(req, res, next) {
  await optionalAuth(req, res, () => {
    if (!req.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    next();
  });
}

module.exports = { optionalAuth, requireAuth };
