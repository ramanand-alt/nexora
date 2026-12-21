const User = require('../models/User');

async function cleanupExpiredDeletions() {
  const result = await User.deleteMany({
    deletionScheduledFor: { $type: 'date', $lte: new Date() },
  });
  if (result.deletedCount > 0) {
    console.log(`[cleanup] Hard-deleted ${result.deletedCount} expired account(s)`);
  }
  return result.deletedCount;
}

function startCleanupWorker() {
  const runCleanup = () => {
    void cleanupExpiredDeletions().catch((err) => {
      console.error('[cleanup] Failed to remove expired accounts:', err);
    });
  };
  runCleanup();
  const timer = setInterval(runCleanup, 60 * 60 * 1000);
  timer.unref?.();
  return timer;
}

module.exports = { startCleanupWorker, cleanupExpiredDeletions };
