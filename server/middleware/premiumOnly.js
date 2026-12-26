const User = require('../models/User');

module.exports = async function premiumOnly(req, res, next) {
  try {
    const user = await User.findById(req.userId).select('plan planExpiresAt');
    if (!user) return res.status(401).json({ error: 'User not found' });

    const expired =
      user.planExpiresAt && new Date(user.planExpiresAt) <= new Date();
    const plan = expired ? 'free' : (user.plan || 'free');
    if (plan !== 'premium') {
      return res.status(403).json({ error: 'Nexora Premium required' });
    }
    return next();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
