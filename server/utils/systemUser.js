const User = require('../models/User');

let cachedId;

async function getSystemUserId() {
  if (cachedId) return cachedId;

  const user = await User.findOne({ email: 'system@nexora.app' }).select('_id');
  if (!user) {
    throw new Error('System user not found. Run npm run create-system-user.');
  }

  cachedId = user._id;
  return cachedId;
}

module.exports = { getSystemUserId };
