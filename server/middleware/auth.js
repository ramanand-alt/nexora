const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'No token provided' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  try {
    const user = await User.findById(payload.id).select('isBlocked isDeactivated');
    if (!user || user.isBlocked || user.isDeactivated) {
      return res.status(401).json({ error: 'Account is unavailable' });
    }
    req.userId = payload.id;
    return next();
  } catch (err) {
    console.error('Authentication account check failed:', err);
    return res.status(500).json({ error: 'Could not verify account status' });
  }
}

module.exports = { requireAuth };