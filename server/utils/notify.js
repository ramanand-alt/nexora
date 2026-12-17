const User = require('../models/User');

const PREFERENCE_KEYS = new Set([
  'suggestions',
  'likes',
  'comments',
  'shares',
  'newFollowers',
  'events',
]);

async function pushNotification(recipientId, notification, prefKey) {
  if (!recipientId) return false;
  if (prefKey && !PREFERENCE_KEYS.has(prefKey)) {
    throw new Error(`Unknown notification preference: ${prefKey}`);
  }

  const filter = {
    _id: recipientId,
    isBlocked: { $ne: true },
    isDeactivated: { $ne: true },
  };
  if (prefKey) filter[`settings.notifications.${prefKey}`] = { $ne: false };

  const result = await User.updateOne(filter, {
    $push: {
      notifications: {
        ...notification,
        isRead: false,
        createdAt: notification.createdAt || new Date(),
      },
    },
  });
  return result.modifiedCount > 0;
}

module.exports = { pushNotification };
