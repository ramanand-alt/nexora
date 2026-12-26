const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const ProfileView = require('../models/ProfileView');

function parseDays(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 30;
  return Math.max(1, Math.min(Math.trunc(parsed), 90));
}

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

function dateSeries(days) {
  const result = [];
  for (let index = 0; index < days; index += 1) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - (days - 1 - index));
    result.push(date);
  }
  return result;
}

function change(current, previous) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

exports.getDashboard = async (req, res) => {
  try {
    const days = parseDays(req.query.days);
    const userId = new mongoose.Types.ObjectId(req.userId);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const dates = dateSeries(days);

    const [user, posts, profileViews] = await Promise.all([
      User.findById(userId).select('followers following plan createdAt').lean(),
      Post.find({ author: userId })
        .select('createdAt likes comments shares saves views')
        .lean(),
      ProfileView.find({
        viewedUser: userId,
        createdAt: { $gte: since },
      })
        .populate('viewer', 'name occupation company plan')
        .lean(),
    ]);

    if (!user) return res.status(404).json({ error: 'User not found' });

    const growthByDay = new Map(dates.map((date) => [dayKey(date), 0]));
    const viewsByDay = new Map(dates.map((date) => [dayKey(date), 0]));
    const engagementByDay = new Map(
      dates.map((date) => [
        dayKey(date),
        { likes: 0, comments: 0, shares: 0, saves: 0 },
      ])
    );

    for (const view of profileViews) {
      const key = dayKey(new Date(view.createdAt));
      if (viewsByDay.has(key)) {
        viewsByDay.set(key, viewsByDay.get(key) + 1);
      }
    }

    for (const post of posts) {
      const key = dayKey(new Date(post.createdAt));
      if (engagementByDay.has(key)) {
        const entry = engagementByDay.get(key);
        entry.likes += (post.likes || []).length;
        entry.comments += (post.comments || []).length;
        entry.shares += post.shares || 0;
        entry.saves += (post.saves || []).length;
      }
    }

    const followerIds = user.followers || [];
    const followerTimestamps = followerIds
      .map((id) => {
        try {
          return new mongoose.Types.ObjectId(id).getTimestamp();
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    let runningFollowers = followerTimestamps.filter(
      (timestamp) => timestamp < dates[0]
    ).length;

    for (const date of dates) {
      const start = new Date(date);
      const end = new Date(date);
      end.setUTCHours(23, 59, 59, 999);
      runningFollowers += followerTimestamps.filter(
        (timestamp) => timestamp >= start && timestamp <= end
      ).length;
      growthByDay.set(dayKey(date), runningFollowers);
    }

    const followers = await User.find({ _id: { $in: followerIds } })
      .select('occupation company plan')
      .lean();
    const occupationMap = new Map();
    const companyMap = new Map();
    const planMap = new Map();
    for (const follower of followers) {
      const occupation = follower.occupation || 'Unknown';
      const company = follower.company || 'Not specified';
      const plan = follower.plan || 'free';
      occupationMap.set(occupation, (occupationMap.get(occupation) || 0) + 1);
      companyMap.set(company, (companyMap.get(company) || 0) + 1);
      planMap.set(plan, (planMap.get(plan) || 0) + 1);
    }

    const sortMap = (map) =>
      [...map.entries()]
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => b.value - a.value);

    const topPosts = posts
      .map((post) => {
        const likes = (post.likes || []).length;
        const comments = (post.comments || []).length;
        const shares = post.shares || 0;
        const saves = (post.saves || []).length;
        return {
          _id: post._id,
          likes,
          comments,
          shares,
          saves,
          engagement: likes + comments + shares + saves,
          createdAt: post.createdAt,
        };
      })
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 5);

    const previousSince = new Date(since.getTime() - days * 24 * 60 * 60 * 1000);
    const [previousViews, previousFollowers] = await Promise.all([
      ProfileView.countDocuments({
        viewedUser: userId,
        createdAt: { $gte: previousSince, $lt: since },
      }),
      Promise.resolve(
        followerTimestamps.filter(
          (timestamp) => timestamp >= previousSince && timestamp < since
        ).length
      ),
    ]);

    const currentFollowers = followerTimestamps.filter(
      (timestamp) => timestamp >= since
    ).length;
    const totalViews = profileViews.length;
    const uniqueVisitors = new Set(
      profileViews.map((view) => String(view.viewer?._id || view.viewer))
    ).size;

    const growthSeries = [...growthByDay.entries()].map(([date, value]) => ({
      date,
      label: new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      value,
    }));
    const viewsSeries = [...viewsByDay.entries()].map(([date, value]) => ({
      date,
      label: new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      value,
    }));
    const engagementSeries = [...engagementByDay.entries()].map(([date, entry]) => ({
      date,
      label: new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      ...entry,
      total: entry.likes + entry.comments + entry.shares + entry.saves,
    }));

    return res.json({
      days,
      summary: {
        followers: followerIds.length,
        following: (user.following || []).length,
        posts: posts.length,
        totalViews,
        uniqueVisitors,
        newFollowers: currentFollowers,
        viewsChange: change(totalViews, previousViews),
        followersChange: change(currentFollowers, previousFollowers),
      },
      series: {
        growth: growthSeries,
        views: viewsSeries,
        engagement: engagementSeries,
      },
      audiences: {
        topOccupations: sortMap(occupationMap).slice(0, 8),
        topCompanies: sortMap(companyMap).slice(0, 8),
        planBreakdown: sortMap(planMap),
      },
      topPosts,
    });
  } catch (err) {
    console.error('analytics dashboard error:', err);
    return res.status(500).json({ error: err.message });
  }
};
