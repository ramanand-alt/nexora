const mongoose = require('mongoose');
const User = require('../models/User');
const Business = require('../models/Business');
const { pushNotification } = require('../utils/notify');
const { getBusinessAccess } = require('../utils/businessAccess');

const ALLOWED_PERMISSIONS = ['full', 'jobs', 'internships', 'posts', 'events', 'applicants'];
const POPULATED_MANAGERS = 'name email profileImageUrl occupation';

function normalizePermissions(permissions) {
  if (!Array.isArray(permissions) ||
      permissions.some((permission) => !ALLOWED_PERMISSIONS.includes(permission))) {
    return null;
  }

  const unique = [...new Set(permissions)];
  return unique.includes('full') ? ['full'] : unique;
}

function isValidObjectId(value) {
  return mongoose.Types.ObjectId.isValid(value);
}

async function populateManagers(business) {
  await business.populate('managers.user', POPULATED_MANAGERS);
  return business.managers || [];
}

exports.listManagers = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid business id' });
    }

    const business = await Business.findById(req.params.id)
      .select('owner managers')
      .populate('managers.user', POPULATED_MANAGERS);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    if (String(business.owner) !== String(req.userId)) {
      return res.status(403).json({ error: 'Owner only' });
    }
    return res.json({ managers: business.managers || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to load business managers' });
  }
};

exports.addManager = async (req, res) => {
  try {
    const { userId, permissions } = req.body || {};
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid business id' });
    }
    if (!isValidObjectId(userId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }

    const normalized = normalizePermissions(permissions);
    if (!normalized?.length) {
      return res.status(400).json({ error: 'At least one valid permission is required' });
    }

    const business = await Business.findById(req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    if (String(business.owner) !== String(req.userId)) {
      return res.status(403).json({ error: 'Owner only' });
    }
    if (String(userId) === String(business.owner)) {
      return res.status(400).json({ error: 'Owner already has full access' });
    }

    const target = await User.findById(userId).select('_id name email');
    if (!target) return res.status(404).json({ error: 'User not found' });

    const existing = (business.managers || []).find(
      (manager) => String(manager.user) === String(userId)
    );
    if (existing) {
      existing.permissions = normalized;
    } else {
      business.managers = business.managers || [];
      business.managers.push({
        user: userId,
        permissions: normalized,
        invitedBy: req.userId,
      });
    }
    await business.save();

    let notificationWarning = '';
    try {
      const notificationSent = await pushNotification(userId, {
        type: 'system',
        sender: req.userId,
        message: `You were granted access to manage ${business.brandName || business.legalName}.`,
      }, null);
      if (!notificationSent) {
        notificationWarning = 'Access was granted, but the notification could not be delivered.';
      }
    } catch (err) {
      console.error('Business manager notification failed:', err);
      notificationWarning = 'Access was granted, but the notification could not be sent.';
    }

    const managers = await populateManagers(business);
    return res.json({ success: true, managers, notificationWarning });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to add business manager' });
  }
};

exports.updateManager = async (req, res) => {
  try {
    const { permissions } = req.body || {};
    if (!isValidObjectId(req.params.id) || !isValidObjectId(req.params.userId)) {
      return res.status(400).json({ error: 'Invalid business or user id' });
    }

    const normalized = normalizePermissions(permissions);
    if (!normalized) {
      return res.status(400).json({ error: 'permissions must contain valid permissions' });
    }

    const business = await Business.findById(req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    if (String(business.owner) !== String(req.userId)) {
      return res.status(403).json({ error: 'Owner only' });
    }

    const manager = (business.managers || []).find(
      (entry) => String(entry.user) === String(req.params.userId)
    );
    if (!manager) return res.status(404).json({ error: 'Manager not found' });

    manager.permissions = normalized;
    await business.save();
    const managers = await populateManagers(business);
    return res.json({ success: true, managers });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to update business manager' });
  }
};

exports.removeManager = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id) || !isValidObjectId(req.params.userId)) {
      return res.status(400).json({ error: 'Invalid business or user id' });
    }

    const business = await Business.findById(req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    if (String(business.owner) !== String(req.userId)) {
      return res.status(403).json({ error: 'Owner only' });
    }

    const previousCount = (business.managers || []).length;
    business.managers = (business.managers || []).filter(
      (manager) => String(manager.user) !== String(req.params.userId)
    );
    if (business.managers.length === previousCount) {
      return res.status(404).json({ error: 'Manager not found' });
    }
    await business.save();
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to remove business manager' });
  }
};

exports.myAccess = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid business id' });
    }

    const access = await getBusinessAccess(req.userId, req.params.id);
    if (!access) return res.json({ role: null, permissions: [] });
    return res.json({ role: access.role, permissions: access.permissions });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to load business access' });
  }
};

exports.searchUsers = async (req, res) => {
  try {
    const ownerBusiness = await Business.findOne({ owner: req.userId }).select('_id');
    if (!ownerBusiness) return res.status(403).json({ error: 'No business found' });

    const query = String(req.query.q || '').trim();
    if (!query) return res.json([]);

    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const users = await User.find({
      _id: { $ne: req.userId },
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
      $or: [
        { name: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
      ],
    })
      .select('name email occupation profileImageUrl')
      .limit(10);

    return res.json(users);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to search users' });
  }
};
