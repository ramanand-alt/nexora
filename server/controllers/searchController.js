const User = require('../models/User');
const Business = require('../models/Business');
const Event = require('../models/Event');
const { getBlockSets, getHiddenUserIds } = require('../utils/blocks');

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.unifiedSearch = async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    if (!query) return res.json({ users: [], companies: [], events: [] });

    const rx = { $regex: escapeRegex(query), $options: 'i' };
    const blockSets = await getBlockSets(req.userId);
    const userFilter = {
      _id: { $nin: [...getHiddenUserIds(blockSets)] },
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
      $or: [{ name: rx }, { username: rx }, { occupation: rx }, { skills: rx }],
    };

    const [users, companies, events] = await Promise.all([
      User.find(userFilter)
        .select('name username occupation profileImageUrl company')
        .limit(10)
        .lean(),
      Business.find({
        status: 'Verified',
        $or: [{ brandName: rx }, { legalName: rx }, { businessCategory: rx }],
      })
        .select('brandName legalName logoUrl businessCategory followers')
        .limit(10)
        .lean(),
      Event.find({
        status: { $in: ['Published', 'Ongoing'] },
        $or: [{ title: rx }, { tags: rx }, { description: rx }],
      })
        .populate('business', 'brandName logoUrl')
        .select('title eventType eventStart mode bannerUrl business')
        .sort({ eventStart: 1 })
        .limit(10)
        .lean(),
    ]);

    res.json({ users, companies, events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
