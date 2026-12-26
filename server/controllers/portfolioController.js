const crypto = require('crypto');
const User = require('../models/User');
const Portfolio = require('../models/Portfolio');
const ContactMessage = require('../models/ContactMessage');
const UserRating = require('../models/UserRating');

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,29}$/;
const RESERVED = new Set([
  'www', 'api', 'admin', 'app', 'dashboard', 'mail', 'ftp',
  'staging', 'test', 'beta', 'help', 'support', 'docs',
]);
const SECTION_DEFAULTS = [
  ['hero', 'Home'],
  ['about', 'About'],
  ['skills', 'Skills'],
  ['education', 'Education'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['services', 'Services'],
  ['certificates', 'Certificates'],
  ['testimonials', 'Testimonials'],
  ['blog', 'Blog'],
  ['contact', 'Contact'],
  ['social', 'Social'],
].map(([key, label], order) => ({ key, label, visible: true, order }));

const SECTION_MODELS = {
  projects: {
    fields: [
      'title', 'description', 'imageUrl', 'galleryUrls', 'link', 'repoUrl',
      'tags', 'category', 'featured', 'startDate', 'endDate',
    ],
  },
  services: {
    fields: ['title', 'description', 'icon', 'priceRange', 'featured'],
  },
  certificates: {
    fields: ['title', 'issuer', 'issueDate', 'imageUrl', 'pdfUrl', 'verifyUrl'],
  },
  testimonials: {
    fields: [
      'clientName', 'clientTitle', 'clientCompany', 'clientPhotoUrl',
      'content', 'rating', 'approved',
    ],
  },
  posts: {
    fields: [
      'title', 'slug', 'excerpt', 'content', 'coverImageUrl', 'featuredImageUrl',
      'fontFamily', 'scheduledAt', 'tags', 'published',
    ],
  },
};

function frontendBaseUrl() {
  return (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');
}

function publicUrls(slug) {
  if (!slug) return { publicUrl: null, publicPathUrl: null };
  return {
    publicUrl: `${slug}.${process.env.PLATFORM_DOMAIN || 'nexora.app'}`,
    publicPathUrl: `${frontendBaseUrl()}/portfolio/${slug}`,
  };
}

async function getOrCreate(userId) {
  let portfolio = await Portfolio.findOne({ user: userId });
  if (portfolio) {
    if (!Array.isArray(portfolio.sections) || portfolio.sections.length === 0) {
      portfolio.sections = SECTION_DEFAULTS;
      await portfolio.save();
    }
    return portfolio;
  }

  const user = await User.findById(userId)
    .select('username name occupation company bio profileImageUrl address');
  if (!user) throw new Error('User not found');

  portfolio = await Portfolio.create({
    user: userId,
    slug: user.username || undefined,
    headline: user.name || '',
    tagline: user.occupation
      ? `${user.occupation}${user.company ? ` at ${user.company}` : ''}`
      : '',
    about: user.bio || '',
    avatarUrl: user.profileImageUrl || '',
    location: user.address || '',
    sections: SECTION_DEFAULTS,
  });
  return portfolio;
}

exports.getMine = async (req, res) => {
  try {
    const portfolio = await getOrCreate(req.userId);
    const user = await User.findById(req.userId).select(
      'username name occupation company profileImageUrl bio skills educations experiences location address mobile email website linkedinUrl githubUrl'
    );
    if (!user) return res.status(404).json({ error: 'User not found' });

    return res.json({
      portfolio,
      user: {
        username: user.username,
        name: user.name,
        occupation: user.occupation,
        company: user.company,
        profileImageUrl: user.profileImageUrl,
        bio: user.bio,
        skills: user.skills || [],
        educations: user.educations || [],
        experiences: user.experiences || [],
        location: user.location || user.address || '',
        email: user.email,
        mobile: user.mobile,
        website: user.website,
        linkedinUrl: user.linkedinUrl,
        githubUrl: user.githubUrl,
      },
      ...(portfolio.enabled ? publicUrls(portfolio.slug) : {
        publicUrl: null,
        publicPathUrl: null,
      }),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.updateMine = async (req, res) => {
  try {
    const portfolio = await getOrCreate(req.userId);
    const body = req.body || {};

    if (body.slug !== undefined) {
      const slug = String(body.slug).toLowerCase().trim();
      if (!SLUG_RE.test(slug)) {
        return res.status(400).json({
          error: 'Slug must be 2–30 chars, lowercase letters/numbers/hyphens',
        });
      }
      if (RESERVED.has(slug)) {
        return res.status(400).json({ error: 'This slug is reserved' });
      }
      if (slug !== portfolio.slug) {
        const clash = await Portfolio.findOne({
          slug,
          _id: { $ne: portfolio._id },
        });
        if (clash) {
          return res.status(409).json({ error: 'This slug is already taken' });
        }
        portfolio.slug = slug;
      }
    }

    [
      'headline', 'tagline', 'location', 'availability', 'avatarUrl',
      'coverImageUrl', 'cvUrl', 'hireMeEnabled', 'hireMeEmail', 'resumeLabel',
      'about', 'careerObjective', 'philosophy', 'contactEmail', 'contactPhone',
      'contactAddress', 'googleMapsEmbedUrl', 'googleMapsLocation',
      'aboutImageUrl', 'whatsappUrl', 'accentColor', 'seoTitle',
      'seoDescription', 'ogImageUrl', 'noIndex',
    ].forEach((key) => {
      if (body[key] !== undefined) portfolio[key] = body[key];
    });

    if (body.theme && ['gradient', 'dark', 'light', 'minimal', 'ocean', 'sunset'].includes(body.theme)) {
      portfolio.theme = body.theme;
    }
    if (body.fontFamily && ['inter', 'poppins', 'dm', 'space'].includes(body.fontFamily)) {
      portfolio.fontFamily = body.fontFamily;
    }
    if (body.template && ['modern', 'classic', 'creative', 'minimal'].includes(body.template)) {
      portfolio.template = body.template;
    }

    for (const key of ['typingRoles', 'interests', 'achievements', 'goals', 'softSkills', 'seoKeywords']) {
      if (Array.isArray(body[key])) {
        portfolio[key] = body[key].filter(Boolean).slice(0, key === 'typingRoles' ? 8 : 30);
      }
    }
    if (Array.isArray(body.socialLinks)) {
      portfolio.socialLinks = body.socialLinks
        .filter((link) => link?.platform && link?.url)
        .slice(0, 12);
    }
    if (Array.isArray(body.skills)) {
      portfolio.skills = body.skills
        .filter((group) => group.category || group.items?.length)
        .slice(0, 12)
        .map((group) => ({
          category: String(group.category || '').slice(0, 60),
          items: (group.items || [])
            .filter((item) => item.name)
            .slice(0, 30)
            .map((item) => ({
              name: String(item.name).slice(0, 60),
              level: Number.isFinite(Number(item.level))
                ? Math.min(100, Math.max(0, Number(item.level)))
                : 80,
            })),
        }));
    }
    if (Array.isArray(body.sections)) {
      const incoming = new Map(body.sections.map((section) => [section.key, section]));
      portfolio.sections = SECTION_DEFAULTS.map((defaultSection) => {
        const section = incoming.get(defaultSection.key) || {};
        return {
          key: defaultSection.key,
          label: section.label !== undefined
            ? String(section.label).slice(0, 80)
            : defaultSection.label,
          visible: section.visible !== undefined
            ? Boolean(section.visible)
            : true,
          order: section.order !== undefined
            ? Number(section.order)
            : defaultSection.order,
        };
      });
    }

    await portfolio.save();
    return res.json({ success: true, portfolio });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.toggleEnabled = async (req, res) => {
  try {
    const portfolio = await getOrCreate(req.userId);
    const enabled = req.body?.enabled === true;

    if (enabled && !portfolio.slug) {
      const user = await User.findById(req.userId).select('username');
      if (!user?.username) {
        return res.status(400).json({
          error: 'Set a username first to activate your portfolio website',
        });
      }
      const clash = await Portfolio.findOne({
        slug: user.username,
        _id: { $ne: portfolio._id },
      });
      if (clash) {
        return res.status(409).json({
          error: 'Your username is already used as a portfolio slug',
        });
      }
      portfolio.slug = user.username;
    }

    portfolio.enabled = enabled;
    await portfolio.save();
    return res.json({
      success: true,
      enabled: portfolio.enabled,
      slug: portfolio.slug,
      ...(portfolio.enabled ? publicUrls(portfolio.slug) : {
        publicUrl: null,
        publicPathUrl: null,
      }),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

function makeCrud(sectionKey) {
  const { fields } = SECTION_MODELS[sectionKey];

  const add = async (req, res) => {
    try {
      const portfolio = await getOrCreate(req.userId);
      const item = {};
      for (const field of fields) {
        if (req.body[field] !== undefined) item[field] = req.body[field];
      }
      if (!item.title && !item.clientName) {
        return res.status(400).json({ error: 'A title is required' });
      }
      if (sectionKey === 'posts' && !item.slug && item.title) {
        item.slug = item.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 80);
      }
      if (sectionKey === 'posts' && item.published) item.publishedAt = new Date();
      portfolio[sectionKey].push(item);
      await portfolio.save();
      return res.status(201).json({
        success: true,
        items: portfolio[sectionKey],
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  };

  const update = async (req, res) => {
    try {
      const portfolio = await getOrCreate(req.userId);
      const item = portfolio[sectionKey].id(req.params.id);
      if (!item) return res.status(404).json({ error: 'Item not found' });
      for (const field of fields) {
        if (req.body[field] !== undefined) item[field] = req.body[field];
      }
      if (sectionKey === 'posts' && req.body.published === true && !item.publishedAt) {
        item.publishedAt = new Date();
      }
      await portfolio.save();
      return res.json({ success: true, items: portfolio[sectionKey] });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  };

  const remove = async (req, res) => {
    try {
      const portfolio = await getOrCreate(req.userId);
      const item = portfolio[sectionKey].id(req.params.id);
      if (!item) return res.status(404).json({ error: 'Item not found' });
      portfolio[sectionKey].pull(item._id);
      await portfolio.save();
      return res.json({ success: true, items: portfolio[sectionKey] });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  };

  return { add, update, remove };
}

Object.keys(SECTION_MODELS).forEach((sectionKey) => {
  const crud = makeCrud(sectionKey);
  exports[`add_${sectionKey}`] = crud.add;
  exports[`update_${sectionKey}`] = crud.update;
  exports[`remove_${sectionKey}`] = crud.remove;
});

const contactRateMap = new Map();

exports.submitContact = async (req, res) => {
  try {
    const ip = (req.headers['x-forwarded-for'] || req.ip || '')
      .toString().split(',')[0].trim();
    const now = Date.now();
    const entry = contactRateMap.get(ip) || {
      count: 0,
      resetAt: now + 60 * 60 * 1000,
    };
    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + 60 * 60 * 1000;
    }
    if (entry.count >= 5) {
      return res.status(429).json({ error: 'Too many messages. Try again later.' });
    }
    entry.count += 1;
    contactRateMap.set(ip, entry);

    const { name, email, message } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required' });
    }
    if (String(message).length < 10 || String(message).length > 3000) {
      return res.status(400).json({ error: 'Message must be 10–3000 characters' });
    }

    const slug = String(req.params.slug || '').toLowerCase();
    const portfolio = await Portfolio.findOne({ slug, enabled: true })
      .select('user');
    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }

    await ContactMessage.create({
      portfolio: portfolio._id,
      toUser: portfolio.user,
      name: String(name).trim().slice(0, 120),
      email: String(email).trim().slice(0, 200),
      message: String(message).trim().slice(0, 3000),
      ip,
    });
    await Portfolio.updateOne(
      { _id: portfolio._id },
      { $inc: { contactSubmissions: 1 } }
    );
    return res.status(201).json({
      success: true,
      message: 'Message sent. They will get back to you soon.',
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    const days = Math.min(Number(req.query.days) || 30, 90);
    const portfolio = await getOrCreate(req.userId);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const daily = (portfolio.dailyViews || [])
      .filter((item) => new Date(item.date) >= since)
      .sort((a, b) => a.date.localeCompare(b.date));

    return res.json({
      days,
      totals: {
        views: portfolio.views || 0,
        uniqueVisitors: (portfolio.uniqueVisitorIds || []).length,
        resumeDownloads: portfolio.resumeDownloads || 0,
        contactSubmissions: portfolio.contactSubmissions || 0,
        projectViews: portfolio.projectViews || 0,
      },
      daily,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getMyMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find({ toUser: req.userId })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return res.json({
      messages,
      unread: messages.filter((message) => !message.read).length,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.markMessageRead = async (req, res) => {
  try {
    const message = await ContactMessage.findOneAndUpdate(
      { _id: req.params.id, toUser: req.userId },
      { $set: { read: true } },
      { new: true }
    );
    if (!message) return res.status(404).json({ error: 'Message not found' });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const result = await ContactMessage.deleteOne({
      _id: req.params.id,
      toUser: req.userId,
    });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getPublicBySlug = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const portfolio = await Portfolio.findOne({ slug, enabled: true }).lean();
    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }

    const today = new Date().toISOString().slice(0, 10);
    const ip = (req.headers['x-forwarded-for'] || req.ip || '')
      .toString().split(',')[0].trim();
    const visitorHash = crypto.createHash('sha1')
      .update(`${ip}|${req.headers['user-agent'] || ''}`)
      .digest('hex').slice(0, 24);
    const update = {
      $inc: { views: 1 },
      $set: { lastViewedAt: new Date() },
    };
    const dailyIndex = (portfolio.dailyViews || [])
      .findIndex((item) => item.date === today);
    if (dailyIndex >= 0) {
      update.$inc[`dailyViews.${dailyIndex}.count`] = 1;
    } else {
      update.$push = { dailyViews: { date: today, count: 1 } };
    }
    if (!(portfolio.uniqueVisitorIds || []).includes(visitorHash)) {
      update.$addToSet = { uniqueVisitorIds: visitorHash };
    }
    await Portfolio.updateOne({ _id: portfolio._id }, update);

    const user = await User.findById(portfolio.user).select(
      'name username occupation company bio skills experiences educations profileImageUrl location address website linkedinUrl githubUrl mobile email ratingSummary'
    ).lean();
    if (!user) {
      return res.status(404).json({ error: 'Portfolio owner not found' });
    }

    const ratings = await UserRating.find({ rated: portfolio.user })
      .populate('rater', 'name profileImageUrl occupation')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    const reviews = ratings.filter((rating) => rating.rater && rating.review);

    return res.json({
      portfolio: {
        ...portfolio,
        testimonials: (portfolio.testimonials || []).filter((item) => item.approved),
        posts: (portfolio.posts || []).filter((item) => {
          if (!item.published) return false;
          return !item.scheduledAt || new Date(item.scheduledAt) <= new Date();
        }),
      },
      user: {
        name: user.name,
        username: user.username,
        occupation: user.occupation,
        company: user.company,
        bio: user.bio,
        skills: user.skills || [],
        experiences: user.experiences || [],
        educations: user.educations || [],
        profileImageUrl: user.profileImageUrl,
        location: user.location || user.address || '',
        website: user.website,
        linkedinUrl: user.linkedinUrl,
        githubUrl: user.githubUrl,
        mobile: user.mobile,
        email: user.email,
      },
      reviews,
      reviewSummary: user.ratingSummary || { average: 0, count: 0 },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getPublicPost = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const postSlug = String(req.params.postSlug || '').toLowerCase();
    const portfolio = await Portfolio.findOne({ slug, enabled: true }).lean();
    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }

    const post = (portfolio.posts || []).find(
      (item) => item.slug === postSlug && item.published
    );
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.scheduledAt && new Date(post.scheduledAt) > new Date()) {
      return res.status(404).json({ error: 'Post not yet published' });
    }

    await Portfolio.updateOne(
      { _id: portfolio._id, 'posts.slug': postSlug },
      { $inc: { 'posts.$.views': 1 } }
    );
    const author = await User.findById(portfolio.user)
      .select('name username occupation profileImageUrl')
      .lean();

    return res.json({
      post,
      portfolio: {
        slug: portfolio.slug,
        theme: portfolio.theme,
        accentColor: portfolio.accentColor,
        fontFamily: portfolio.fontFamily,
        avatarUrl: portfolio.avatarUrl,
      },
      author,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.trackProjectView = async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({
      slug: req.params.slug,
      enabled: true,
    });
    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    const project = portfolio.projects.id(req.params.projectId);
    if (project) project.views = (project.views || 0) + 1;
    await portfolio.save();
    await Portfolio.updateOne(
      { _id: portfolio._id },
      { $inc: { projectViews: 1 } }
    );
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.trackCvDownload = async (req, res) => {
  try {
    await Portfolio.updateOne(
      { slug: req.params.slug, enabled: true },
      { $inc: { resumeDownloads: 1 } }
    );
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
