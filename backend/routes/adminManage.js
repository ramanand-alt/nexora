const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { requireAdmin, requireSuperAdmin } = require('../middleware/adminAuth');
const User = require('../models/User');
const Business = require('../models/Business');
const Post = require('../models/Post');
const Feedback = require('../models/Feedback');
const Job = require('../models/Job');
const Event = require('../models/Event');
const Application = require('../models/Application');
const EventRegistration = require('../models/EventRegistration');
const EventScore = require('../models/EventScore');
const adminPricing = require('../controllers/adminPricingController');
const {
  listFeedback,
  updateFeedbackPriority,
  acceptFeedback,
  rejectFeedback,
  alreadyReportedFeedback,
} = require('../controllers/feedbackAdminController');

/* ============================================================
 *  EXISTING ROUTES (unchanged behavior, but admin users are
 *  now excluded from the regular user list)
 * ============================================================ */

router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const regularUserFilter = { isAdmin: { $ne: true } };
    const [
      totalUsers,
      totalBusinesses,
      pendingBusinesses,
      verifiedBusinesses,
      totalPosts,
      totalFeedback,
      newFeedback,
      blockedUsers,
      totalJobs,
      totalInternships,
      totalEvents,
      totalEventsPublished,
      totalApplications
    ] = await Promise.all([
      User.countDocuments(regularUserFilter),
      Business.countDocuments(),
      Business.countDocuments({ status: 'Pending' }),
      Business.countDocuments({ status: 'Verified' }),
      Post.countDocuments(),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: 'New' }),
      User.countDocuments({ ...regularUserFilter, isBlocked: true }),
      Job.countDocuments({ type: 'Job' }),
      Job.countDocuments({ type: 'Internship' }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'Published' }),
      Application.countDocuments()
    ]);

    const profileFields = [
      'name',
      'email',
      'address',
      'education',
      'occupation',
      'skills',
      'company',
      'website',
      'gender',
      'dob',
    ];
    const usersForCompletion = await User.find(regularUserFilter)
      .select(profileFields.join(' '))
      .lean();
    const totalCompletion = usersForCompletion.reduce((total, user) => {
      const completedFields = profileFields.filter((field) => {
        const value = user[field];
        return Array.isArray(value)
          ? value.length > 0
          : value != null && String(value).trim() !== '';
      }).length;

      return total + (completedFields / profileFields.length) * 100;
    }, 0);
    const avgProfileCompletion = totalUsers
      ? Math.round(totalCompletion / totalUsers)
      : 0;

    const ratingStats = await Feedback.aggregate([
      { $match: { rating: { $ne: null } } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalRatings: { $sum: 1 },
        },
      },
    ]);
    const avgRating = ratingStats.length
      ? Number(ratingStats[0].avgRating.toFixed(1))
      : 0;
    const totalRatings = ratingStats[0]?.totalRatings || 0;

    const today = new Date();
    const growthStartDate = new Date(Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - 29
    ));
    const userGrowthRaw = await User.aggregate([
      {
        $match: {
          ...regularUserFilter,
          createdAt: { $gte: growthStartDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: 'UTC',
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    const previousPeriodStartDate = new Date(growthStartDate);
    previousPeriodStartDate.setUTCDate(previousPeriodStartDate.getUTCDate() - 30);
    const previousPeriodUsers = await User.countDocuments({
      ...regularUserFilter,
      createdAt: {
        $gte: previousPeriodStartDate,
        $lt: growthStartDate,
      },
    });
    const periodNewUsers = userGrowthRaw.reduce((total, day) => total + day.count, 0);
    let runningTotal = totalUsers - periodNewUsers;
    const growthData = Array.from({ length: 30 }, (_, index) => {
      const date = new Date(growthStartDate);
      date.setUTCDate(date.getUTCDate() + index);
      const dateStr = date.toISOString().slice(0, 10);
      const found = userGrowthRaw.find((day) => day._id === dateStr);
      const daily = found ? found.count : 0;
      runningTotal += daily;

      return {
        date: dateStr,
        label: date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }),
        daily,
        cumulative: runningTotal,
      };
    });
    const growthRate = previousPeriodUsers
      ? Number((((periodNewUsers - previousPeriodUsers) / previousPeriodUsers) * 100).toFixed(1))
      : null;
    const growthDirection = periodNewUsers > previousPeriodUsers
      ? 'up'
      : periodNewUsers < previousPeriodUsers
        ? 'down'
        : 'stable';

    // Fetch Recent Data for the dashboard
    const recentUsers = await User.find(regularUserFilter)
      .select('name email createdAt profileImageUrl')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

      const recentBusinesses = await Business.find()
      .select('brandName legalName status applicationId createdAt logoUrl')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

      const recentFeedback = await Feedback.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

      // Engagement aggregations for posts
    const postStats = await Post.aggregate([
      {
        $group: {
          _id: null,
          totalLikes: { $sum: { $size: { $ifNull: ["$likes", []] } } },
          totalComments: { $sum: { $size: { $ifNull: ["$comments", []] } } },
          totalShares: { $sum: { $ifNull: ["$shares", 0] } }
        }
      }
    ]);

    const engagement = postStats[0] || { totalLikes: 0, totalComments: 0, totalShares: 0 };

    res.json({
      totalUsers,
      totalBusinesses,
      pendingBusinesses,
      verifiedBusinesses,
      totalPosts,
      totalFeedback,
      newFeedback,
      blockedUsers,
      avgProfileCompletion,
      avgRating,
      totalRatings,
      userGrowth: growthData,
      growthRate,
      growthDirection,
      totalLikes: engagement.totalLikes,
      totalComments: engagement.totalComments,
      totalShares: engagement.totalShares,
      recentUsers,
      recentBusinesses,
      recentFeedback,
      totalJobs,
      totalInternships,
      totalEvents,
      totalEventsPublished,
      totalApplications
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: err.message });
  }
});


router.get('/users', requireAdmin, async (req, res) => {
  try {
    console.log('[GET /users] adminId =', req.adminId, 'role =', req.adminRole);

    const users = await User.find({ isAdmin: { $ne: true } }) // safer than isAdmin:false
      .select('-password')
      .sort({ createdAt: -1 })
      .lean(); // lean() is faster + avoids virtual issues

    console.log(`[GET /users] returning ${users.length} users`);
    res.json(users);
  } catch (err) {
    console.error('[GET /users] ERROR:', err); // ← full stack trace
    res.status(500).json({ error: err.message }); // ← expose message in dev
  }
});

router.get('/users/:id', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const posts = await Post.find({ author: user._id }).sort({ createdAt: -1 });
    const business = await Business.findOne({ owner: user._id });
    res.json({ user, posts, business });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/users/:id/block', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.isAdmin) return res.status(403).json({ error: 'Use admin management to block admins' });

    user.isBlocked = !user.isBlocked;
    await user.save();
    res.json({ success: true, isBlocked: user.isBlocked });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/businesses', requireAdmin, async (req, res) => {
  try {
    const businesses = await Business.find()
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });
    res.json(businesses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/businesses/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Verified', 'Rejected', 'Pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const biz = await Business.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!biz) return res.status(404).json({ error: 'Business not found' });
    res.json({ success: true, business: biz });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/businesses/:id', requireAdmin, async (req, res) => {
  try {
    const business = await Business.findById(req.params.id)
      .populate('owner', 'name email coins createdAt');
    if (!business) return res.status(404).json({ error: 'Business not found' });
    res.json(business);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ============================================================
 *  SUPER-ADMIN-ONLY: manage admin accounts
 * ============================================================ */

// List all admins
router.get('/admins', ...requireSuperAdmin, async (req, res) => {
  try {
    const admins = await User.find({ isAdmin: true })
      .select('-password')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json(admins);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


router.get('/feedback', requireAdmin, listFeedback);
router.put('/feedback/:id/priority', requireAdmin, updateFeedbackPriority);
router.put('/feedback/:id/accept', requireAdmin, acceptFeedback);
router.put('/feedback/:id/reject', requireAdmin, rejectFeedback);
router.put('/feedback/:id/already-reported', requireAdmin, alreadyReportedFeedback);
router.get('/plans', requireAdmin, adminPricing.getPlans);
router.put('/plans/:key', requireAdmin, adminPricing.updatePlan);
router.get('/pricing', requireAdmin, adminPricing.getPricing);
router.put('/pricing/:key', requireAdmin, adminPricing.updatePricing);
router.get('/jobs', requireAdmin, async (req, res) => {
  try {
    const { type = '', status = '', q = '' } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { location: rx }];
    }
    const jobs = await Job.find(filter)
      .populate('business', 'brandName legalName logoUrl status')
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();
    const ids = jobs.map((job) => job._id);
    const appCounts = ids.length ? await Application.aggregate([
      { $match: { job: { $in: ids } } },
      {
        $group: {
          _id: '$job',
          count: { $sum: 1 },
          accepted: {
            $sum: { $cond: [{ $eq: ['$status', 'Accepted'] }, 1, 0] },
          },
        },
      },
    ]) : [];
    const countMap = new Map(appCounts.map((item) => [String(item._id), item]));
    return res.json(jobs.map((job) => ({
      ...job,
      applicationCount: countMap.get(String(job._id))?.count || 0,
      acceptedCount: countMap.get(String(job._id))?.accepted || 0,
    })));
  } catch (err) {
    console.error('admin listJobs error:', err);
    return res.status(500).json({ error: err.message });
  }
});

router.get('/jobs/:id', requireAdmin, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('business', 'brandName legalName logoUrl companyEmail contactNumber')
      .lean();
    if (!job) return res.status(404).json({ error: 'Job not found' });
    const applications = await Application.find({ job: job._id })
      .populate('applicant', 'name email occupation profileImageUrl')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ job, applications });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.put('/jobs/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['Open', 'Closed'].includes(status)) {
      return res.status(400).json({ error: 'Status must be Open or Closed' });
    }
    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );
    if (!job) return res.status(404).json({ error: 'Job not found' });
    return res.json({ success: true, status: job.status });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.delete('/jobs/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await Job.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Job not found' });
    await Application.deleteMany({ job: deleted._id });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/events', requireAdmin, async (req, res) => {
  try {
    const { status = '', type = '', q = '' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.eventType = type;
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { tags: rx }];
    }
    const events = await Event.find(filter)
      .populate('business', 'brandName legalName logoUrl status')
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();
    const ids = events.map((event) => event._id);
    const regCounts = ids.length ? await EventRegistration.aggregate([
      { $match: { event: { $in: ids } } },
      {
        $group: {
          _id: '$event',
          count: { $sum: 1 },
          approved: {
            $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, 1, 0] },
          },
        },
      },
    ]) : [];
    const countMap = new Map(regCounts.map((item) => [String(item._id), item]));
    return res.json(events.map((event) => ({
      ...event,
      registrationCount: countMap.get(String(event._id))?.count || 0,
      approvedCount: countMap.get(String(event._id))?.approved || 0,
    })));
  } catch (err) {
    console.error('admin listEvents error:', err);
    return res.status(500).json({ error: err.message });
  }
});

router.get('/events/:id', requireAdmin, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('business', 'brandName legalName logoUrl companyEmail contactNumber')
      .populate('judges.user', 'name email profileImageUrl')
      .lean();
    if (!event) return res.status(404).json({ error: 'Event not found' });
    const registrations = await EventRegistration.find({ event: event._id })
      .populate('user', 'name email profileImageUrl')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ event, registrations });
  } catch (err) {
    console.error('[admin/upload-signature] ERROR:', err);
    return res.status(500).json({ error: err.message });
  }
});

router.delete('/events/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await Event.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Event not found' });
    await EventRegistration.deleteMany({ event: deleted._id });
    await EventScore.deleteMany({ event: deleted._id });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
router.get('/qr-config', requireAdmin, adminPricing.getQrConfig);
router.put('/qr-config', requireAdmin, adminPricing.updateQrConfig);
router.get('/payment-requests', requireAdmin, adminPricing.listPaymentRequests);
router.get('/payment-requests/:id', requireAdmin, adminPricing.getPaymentRequest);
router.put('/payment-requests/:id/approve', requireAdmin, adminPricing.approvePaymentRequest);
router.put('/payment-requests/:id/reject', requireAdmin, adminPricing.rejectPaymentRequest);
router.post('/upload-signature', requireAdmin, (req, res) => {
  try {
    const folder = typeof req.body?.folder === 'string' && req.body.folder
      ? req.body.folder
      : 'nexora_qr';
    if (folder !== 'nexora_qr') {
      return res.status(400).json({ error: 'Invalid upload folder' });
    }
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      console.error('[admin/upload-signature] Missing Cloudinary environment variables');
      return res.status(500).json({ error: 'Cloudinary is not configured on the server' });
    }
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = crypto
      .createHash('sha1')
      .update(`folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
      .digest('hex');
    return res.json({
      apiKey: process.env.CLOUDINARY_API_KEY,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      folder,
      signature,
      timestamp,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Create a new admin (role must be 'admin' — only bootstrapping creates superadmins)
router.post('/admins', ...requireSuperAdmin, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    const requestedRole = role === 'superadmin' ? 'superadmin' : 'admin';

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already in use' });

    const hash = await bcrypt.hash(password, 10);

    const admin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hash,
      isAdmin: true,
      adminRole: requestedRole,
      createdBy: req.adminId,
      isVerified: true,
      // Do NOT set a referralCode; admin is not a regular user
    });

    res.status(201).json({
      success: true,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.adminRole,
        createdAt: admin.createdAt,
      },
    });
  } catch (err) {
    console.error('create admin error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Change an admin's role (promote/demote) — cannot change self, cannot demote last superadmin
router.put('/admins/:id/role', ...requireSuperAdmin, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['admin', 'superadmin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    if (req.params.id === String(req.adminId)) {
      return res.status(400).json({ error: 'You cannot change your own role' });
    }

    const target = await User.findById(req.params.id);
    if (!target || !target.isAdmin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    // If demoting a superadmin, ensure at least one other active superadmin remains
    if (target.adminRole === 'superadmin' && role === 'admin') {
      const otherSuperAdmins = await User.countDocuments({
        _id: { $ne: target._id },
        isAdmin: true,
        adminRole: 'superadmin',
        isBlocked: false,
      });
      if (otherSuperAdmins === 0) {
        return res.status(400).json({
          error: 'Cannot demote the last active super admin',
        });
      }
    }

    target.adminRole = role;
    await target.save();
    res.json({ success: true, admin: { id: target._id, role: target.adminRole } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Block / unblock an admin — cannot block self, cannot block last superadmin
router.put('/admins/:id/block', ...requireSuperAdmin, async (req, res) => {
  try {
    if (req.params.id === String(req.adminId)) {
      return res.status(400).json({ error: 'You cannot block yourself' });
    }

    const target = await User.findById(req.params.id);
    if (!target || !target.isAdmin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    if (target.adminRole === 'superadmin' && !target.isBlocked) {
      const otherActiveSuperAdmins = await User.countDocuments({
        _id: { $ne: target._id },
        isAdmin: true,
        adminRole: 'superadmin',
        isBlocked: false,
      });
      if (otherActiveSuperAdmins === 0) {
        return res.status(400).json({
          error: 'Cannot block the last active super admin',
        });
      }
    }

    target.isBlocked = !target.isBlocked;
    await target.save();
    res.json({ success: true, isBlocked: target.isBlocked });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete an admin — cannot delete self, cannot delete last superadmin
router.delete('/admins/:id', ...requireSuperAdmin, async (req, res) => {
  try {
    if (req.params.id === String(req.adminId)) {
      return res.status(400).json({ error: 'You cannot delete yourself' });
    }

    const target = await User.findById(req.params.id);
    if (!target || !target.isAdmin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    if (target.adminRole === 'superadmin') {
      const otherSuperAdmins = await User.countDocuments({
        _id: { $ne: target._id },
        isAdmin: true,
        adminRole: 'superadmin',
        isBlocked: false,
      });
      if (otherSuperAdmins === 0) {
        return res.status(400).json({
          error: 'Cannot delete the last active super admin',
        });
      }
    }

    await User.deleteOne({ _id: target._id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

