const bcrypt = require('bcryptjs');
const User = require('../models/User');

const MPIN_RE = /^\d{4,6}$/;

async function hasMpin(userId) {
  const user = await User.findById(userId).select('+mpinHash');
  return Boolean(user?.mpinHash);
}

async function verifyMpin(userId, mpin) {
  if (!MPIN_RE.test(String(mpin || ''))) return false;
  const user = await User.findById(userId).select('+mpinHash');
  if (!user?.mpinHash) return false;
  return bcrypt.compare(String(mpin), user.mpinHash);
}

exports.verifyMpin = verifyMpin;
exports.hasMpin = hasMpin;

exports.mpinStatus = async (req, res) => {
  try {
    return res.json({ isSet: await hasMpin(req.userId) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.setupMpin = async (req, res) => {
  try {
    const mpin = String(req.body?.mpin || '');
    if (!MPIN_RE.test(mpin)) {
      return res.status(400).json({ error: 'MPIN must be 4–6 digits' });
    }
    if (await hasMpin(req.userId)) {
      return res.status(409).json({ error: 'MPIN is already set. Use change instead.' });
    }
    const mpinHash = await bcrypt.hash(mpin, 10);
    await User.updateOne(
      { _id: req.userId, mpinHash: { $exists: false } },
      { $set: { mpinHash, mpinSetAt: new Date() } }
    );
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.changeMpin = async (req, res) => {
  try {
    const currentMpin = String(req.body?.currentMpin || '');
    const newMpin = String(req.body?.newMpin || '');
    if (!MPIN_RE.test(newMpin)) {
      return res.status(400).json({ error: 'New MPIN must be 4–6 digits' });
    }
    if (currentMpin === newMpin) {
      return res.status(400).json({ error: 'New MPIN must be different from current' });
    }
    if (!(await verifyMpin(req.userId, currentMpin))) {
      return res.status(401).json({ error: 'Current MPIN is incorrect' });
    }
    const mpinHash = await bcrypt.hash(newMpin, 10);
    await User.updateOne(
      { _id: req.userId },
      { $set: { mpinHash, mpinSetAt: new Date() } }
    );
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
