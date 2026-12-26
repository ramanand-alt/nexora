const mongoose = require('mongoose');
const ProfileView = require('../models/ProfileView');
const User = require('../models/User');

function parseDays(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 30;
  return Math.max(1, Math.min(Math.trunc(parsed), 90));
}

exports.recordView = async (req, res) => {
  try {
    const viewedUser = req.params.id;
    const viewer = req.userId;
    if (!mongoose.Types.ObjectId.isValid(viewedUser)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    if (String(viewedUser) === String(viewer)) {
      return res.status(200).json({ recorded: false, reason: 'self' });
    }

    const since = new Date(Date.now() - 30 * 60 * 1000);
    const recent = await ProfileView.findOne({
      viewedUser,
      viewer,
      createdAt: { $gte: since },
    });
    if (recent) {
      return res.status(200).json({ recorded: false, reason: 'recent' });
    }

    await ProfileView.create({
      viewedUser,
      viewer,
      source: req.body?.source || 'direct',
    });
    return res.status(201).json({ recorded: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getProfileVisitors = async (req, res) => {
  try {
    const days = parseDays(req.query.days);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const agg = await ProfileView.aggregate([
      {
        $match: {
          viewedUser: new mongoose.Types.ObjectId(req.userId),
          createdAt: { $gte: since },
        },
      },
      {
        $group: {
          _id: '$viewer',
          visits: { $sum: 1 },
          lastVisit: { $max: '$createdAt' },
          firstVisit: { $min: '$createdAt' },
        },
      },
      { $sort: { lastVisit: -1 } },
      { $limit: 100 },
    ]);

    const viewerIds = agg.map((item) => item._id);
    const viewers = await User.find({ _id: { $in: viewerIds } })
      .select('name username profileImageUrl occupation company plan')
      .lean();
    const viewerMap = new Map(viewers.map((viewer) => [String(viewer._id), viewer]));

    const visitors = agg
      .map((item) => ({
        ...(viewerMap.get(String(item._id)) || {}),
        visits: item.visits,
        lastVisit: item.lastVisit,
        firstVisit: item.firstVisit,
      }))
      .filter((item) => item.name);

    return res.json({
      days,
      totalVisits: agg.reduce((sum, item) => sum + item.visits, 0),
      uniqueVisitors: visitors.length,
      visitors,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
