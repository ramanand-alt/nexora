const mongoose = require('mongoose');
const User = require('../models/User');
const UserRating = require('../models/UserRating');
const { getBlockSets, isBlockedBetween } = require('../utils/blocks');
const { pushNotification } = require('../utils/notify');

async function recomputeSummary(userId) {
  const [agg] = await UserRating.aggregate([
    { $match: { rated: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: null, average: { $avg: '$stars' }, count: { $sum: 1 } } },
  ]);
  const average = agg ? Math.round(agg.average * 10) / 10 : 0;
  const count = agg ? agg.count : 0;
  await User.updateOne(
    { _id: userId },
    { $set: { 'ratingSummary.average': average, 'ratingSummary.count': count } }
  );
  return { average, count };
}

exports.rateUser = async (req, res) => {
  try {
    const ratedId = req.params.id;
    const raterId = req.userId;
    if (!mongoose.Types.ObjectId.isValid(ratedId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    if (String(ratedId) === String(raterId)) {
      return res.status(400).json({ error: 'You cannot rate yourself' });
    }
    const stars = Number(req.body?.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return res.status(400).json({ error: 'Stars must be an integer from 1 to 5' });
    }
    const review = req.body?.review ? String(req.body.review).trim().slice(0, 500) : '';

    const target = await User.findOne({
      _id: ratedId,
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
    }).select('_id');
    if (!target) return res.status(404).json({ error: 'User not found' });

    const blockSets = await getBlockSets(raterId);
    if (isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, ratedId)) {
      return res.status(403).json({ error: 'You cannot rate this user' });
    }

    const existing = await UserRating.findOne({ rater: raterId, rated: ratedId });
    if (existing) {
      return res.status(409).json({
        error: 'You have already rated this user. Delete your existing rating first.',
      });
    }

    const rating = await UserRating.create({ rater: raterId, rated: ratedId, stars, review });
    await pushNotification(ratedId, {
      type: 'rating',
      sender: raterId,
      message: 'Someone rated your profile.',
      targetType: 'profile',
      targetId: raterId,
    }, null);
    const summary = await recomputeSummary(ratedId);
    return res.json({ success: true, rating, summary });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.deleteRating = async (req, res) => {
  try {
    const ratedId = req.params.id;
    const raterId = req.userId;
    if (!mongoose.Types.ObjectId.isValid(ratedId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    const existing = await UserRating.findOne({ rater: raterId, rated: ratedId });
    if (!existing) return res.status(404).json({ error: 'No rating to delete' });
    await existing.deleteOne();
    const summary = await recomputeSummary(ratedId);
    return res.json({ success: true, summary });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getUserRatings = async (req, res) => {
  try {
    const ratedId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(ratedId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    const blockSets = await getBlockSets(req.userId);
    const ratings = await UserRating.find({ rated: ratedId })
      .populate('rater', 'name profileImageUrl occupation')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const visible = ratings.filter(
      (rating) => rating.rater &&
        !isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, rating.rater._id)
    );
    const user = await User.findById(ratedId).select('ratingSummary').lean();
    return res.json({
      summary: user?.ratingSummary || { average: 0, count: 0 },
      ratings: visible,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getMyRatingOf = async (req, res) => {
  try {
    const ratedId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(ratedId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    const rating = await UserRating.findOne({ rater: req.userId, rated: ratedId }).lean();
    return res.json(rating || null);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
