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
  if (payload.purpose) {
    return res.status(401).json({ error: 'Token cannot be used for this request' });
  }

  try {
    const user = await User.findById(payload.id).select('isBlocked isDeactivated deletionScheduledFor');
    if (!user || user.isBlocked || user.isDeactivated || user.deletionScheduledFor) {
      return res.status(401).json({ error: 'Account is unavailable' });
    }
    req.userId = payload.id;
    return next();
  } catch (err) {
    console.error('Authentication account check failed:', err);
    return res.status(500).json({ error: 'Could not verify account status' });
  }
}

async function requireReactivationAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'No token provided' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired reactivation token' });
  }
  if (payload.purpose !== 'reactivation' || !payload.id) {
    return res.status(401).json({ error: 'A reactivation token is required' });
  }

  try {
    const user = await User.findById(payload.id).select('isBlocked isDeactivated');
    if (!user || user.isBlocked || !user.isDeactivated) {
      return res.status(401).json({ error: 'Account cannot be reactivated' });
    }
    req.userId = String(payload.id);
    return next();
  } catch (err) {
    console.error('Reactivation account check failed:', err);
    return res.status(500).json({ error: 'Could not verify account status' });
  }
}

module.exports = { requireAuth, requireReactivationAuth };