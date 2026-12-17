const User = require('../models/User');

async function getBlockSets(userId) {
  if (!userId) {
    return { blockedByMe: new Set(), blockedMe: new Set() };
  }

  const [user, blockers] = await Promise.all([
    User.findById(userId).select('blockedUsers').lean(),
    User.find({ blockedUsers: userId }).select('_id').lean(),
  ]);

  return {
    blockedByMe: new Set((user?.blockedUsers || []).map(String)),
    blockedMe: new Set(blockers.map(({ _id }) => String(_id))),
  };
}

function isBlockedBetween(blockedByMe, blockedMe, userId) {
  const id = String(userId?._id || userId);
  return blockedByMe.has(id) || blockedMe.has(id);
}

function getHiddenUserIds({ blockedByMe, blockedMe }) {
  return new Set([...blockedByMe, ...blockedMe]);
}

module.exports = { getBlockSets, getHiddenUserIds, isBlockedBetween };
