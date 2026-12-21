const bcrypt = require('bcryptjs');
const OTP = require('../models/OTP');
const User = require('../models/User');
const { signAccessToken } = require('../utils/authTokens');

const GRACE_PERIOD_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;

exports.deactivateAccount = async (req, res) => {
  try {
    if (req.body?.acceptedTerms !== true) {
      return res.status(400).json({ error: 'You must accept the deactivation terms' });
    }
    const now = new Date();
    const user = await User.findOneAndUpdate(
      { _id: req.userId, isDeactivated: { $ne: true } },
      {
        $set: { isDeactivated: true, deactivatedAt: now },
        $unset: {
          deletionRequestedAt: 1,
          deletionScheduledFor: 1,
          deletionReason: 1,
          deletionVerificationMethod: 1,
        },
      },
      { new: true }
    ).select('_id');

    if (!user) {
      const exists = await User.exists({ _id: req.userId });
      return res.status(exists ? 409 : 404).json({
        error: exists ? 'Account is already deactivated' : 'User not found',
      });
    }

    req.app.get('io')?.in(`user:${req.userId}`).disconnectSockets(true);
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Account deactivation failed:', err);
    return res.status(500).json({ error: 'Could not deactivate account' });
  }
};

exports.reactivateAccount = async (req, res) => {
  try {
    const now = new Date();
    const user = await User.findById(req.userId).select('isDeactivated deletionScheduledFor');
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!user.isDeactivated) {
      return res.status(409).json({ error: 'Account is already active' });
    }

    if (user.deletionScheduledFor && user.deletionScheduledFor <= now) {
      const result = await User.deleteOne({ _id: req.userId, deletionScheduledFor: { $lte: now } });
      const accountStillExists = result.deletedCount === 0
        && await User.exists({ _id: req.userId });
      return res.status(!accountStillExists ? 410 : 409).json({
        error: !accountStillExists
          ? 'The account deletion grace period has expired'
          : 'Account status changed. Please sign in again.',
      });
    }

    const reactivatedUser = await User.findOneAndUpdate(
      {
        _id: req.userId,
        isDeactivated: true,
        $or: [
          { deletionScheduledFor: null },
          { deletionScheduledFor: { $gt: now } },
        ],
      },
      {
        $set: { isDeactivated: false, deactivatedAt: null },
        $unset: {
          deletionRequestedAt: 1,
          deletionScheduledFor: 1,
          deletionReason: 1,
          deletionVerificationMethod: 1,
        },
      },
      { new: true }
    ).select('_id');

    if (!reactivatedUser) {
      return res.status(409).json({ error: 'Account could not be reactivated' });
    }

    return res.status(200).json({
      success: true,
      token: signAccessToken(String(reactivatedUser._id)),
    });
  } catch (err) {
    console.error('Account reactivation failed:', err);
    return res.status(500).json({ error: 'Could not reactivate account' });
  }
};

exports.requestDeletion = async (req, res) => {
  try {
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    const verifyMethod = typeof req.body?.verifyMethod === 'string'
      ? req.body.verifyMethod.trim()
      : '';
    const acceptedTerms = req.body?.acceptedTerms === true;

    if (reason.length < 10 || reason.length > 500) {
      return res.status(400).json({ error: 'Reason must be between 10 and 500 characters' });
    }
    if (!acceptedTerms) {
      return res.status(400).json({ error: 'You must accept the deletion terms' });
    }
    if (!['password', 'otp'].includes(verifyMethod)) {
      return res.status(400).json({ error: 'Choose a supported verification method' });
    }

    const user = await User.findById(req.userId).select('+password email isDeactivated deletionScheduledFor');
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.isDeactivated || user.deletionScheduledFor) {
      return res.status(409).json({ error: 'Account is already deactivated or scheduled for deletion' });
    }

    if (verifyMethod === 'password') {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!password || !user.password || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'Password is incorrect' });
      }
    } else {
      const otpValue = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
      if (!/^\d{6}$/.test(otpValue)) {
        return res.status(400).json({ error: 'Enter the 6-digit email code' });
      }

      const validOtp = await OTP.findOne({
        email: user.email,
        otp: otpValue,
        createdAt: { $gt: new Date(Date.now() - OTP_TTL_MS) },
      });
      if (!validOtp) return res.status(401).json({ error: 'Email code is invalid or expired' });
      await OTP.deleteMany({ email: user.email });
    }

    const now = new Date();
    const deletionScheduledFor = new Date(now.getTime() + GRACE_PERIOD_DAYS * DAY_MS);
    const scheduledUser = await User.findOneAndUpdate(
      {
        _id: req.userId,
        isDeactivated: { $ne: true },
        deletionScheduledFor: null,
      },
      {
        $set: {
          isDeactivated: true,
          deactivatedAt: now,
          deletionRequestedAt: now,
          deletionScheduledFor,
          deletionReason: reason,
          deletionVerificationMethod: verifyMethod,
        },
      },
      { new: true }
    ).select('_id');

    if (!scheduledUser) {
      return res.status(409).json({ error: 'Account has already been deactivated or scheduled for deletion' });
    }

    req.app.get('io')?.in(`user:${req.userId}`).disconnectSockets(true);
    return res.status(200).json({
      success: true,
      deletionScheduledFor,
      message: `Account deletion is scheduled for ${deletionScheduledFor.toDateString()}.`,
    });
  } catch (err) {
    console.error('Account deletion request failed:', err);
    return res.status(500).json({ error: 'Could not schedule account deletion' });
  }
};
