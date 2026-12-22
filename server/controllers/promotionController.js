const mongoose = require('mongoose');
const Promotion = require('../models/Promotion');
const Business = require('../models/Business');
const Job = require('../models/Job');
const Event = require('../models/Event');
const Post = require('../models/Post');
const User = require('../models/User');
const { getBusinessAccess, hasPermission } = require('../utils/businessAccess');

const MIN_DAILY_BUDGET = 50;
const MAX_DURATION_DAYS = 90;

async function getOwnedBusiness(userId) {
  return Business.findOne({ owner: userId }).select('_id brandName legalName logoUrl bannerUrl description');
}

async function verifyItem(userId, itemType, itemRef, businessId) {
  if (!mongoose.Types.ObjectId.isValid(itemRef)) return null;
  if (itemType === 'business') {
    if (!mongoose.Types.ObjectId.isValid(businessId)) return null;
    const access = await getBusinessAccess(userId, businessId);
    return access && hasPermission(access.permissions, 'posts') ? access.business : null;
  }
  const Model = itemType === 'job' ? Job : Event;
  const item = await Model.findById(itemRef);
  if (!item) return null;
  const access = await getBusinessAccess(userId, item.business);
  const scope = itemType === 'job' ? 'jobs' : 'events';
  return access && hasPermission(access.permissions, scope) ? item : null;
}

async function createPromotedPost(promotion, business, item, userId) {
  let content = promotion.headline;
  if (promotion.body) content += `\n\n${promotion.body}`;

  let mediaUrl = '';
  let mediaType = 'none';
  if (promotion.itemType === 'job' && item?.postImageUrl) {
    mediaUrl = item.postImageUrl;
    mediaType = 'image';
  } else if (promotion.itemType === 'event' && item?.bannerUrl) {
    mediaUrl = item.bannerUrl;
    mediaType = 'image';
  } else if (promotion.itemType === 'business' && business?.logoUrl) {
    mediaUrl = business.logoUrl;
    mediaType = 'image';
  }

  return Post.create({
    author: userId,
    business: business._id,
    authorType: 'business',
    content,
    mediaUrl,
    mediaUrls: mediaUrl ? [mediaUrl] : [],
    mediaType,
    visibility: 'public',
    promoted: true,
    promotedType: promotion.itemType,
    promotedRef: promotion.itemRef,
  });
}

exports.previewItem = async (req, res) => {
  try {
    const { type, id } = req.query;
    if (!['job', 'event', 'business'].includes(type)) {
      return res.status(400).json({ error: 'Invalid promotion type' });
    }
    if (type === 'business') {
      const business = await getOwnedBusiness(req.userId);
      if (!business) return res.status(403).json({ error: 'Register a business first' });
      return res.json({ type, item: business, business });
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid item id' });
    }
    const business = await getOwnedBusiness(req.userId);
    if (!business) return res.status(403).json({ error: 'Register a business first' });
    const item = await verifyItem(req.userId, type, id, business._id);
    if (!item) return res.status(404).json({ error: 'Item not found or not yours' });
    return res.json({ type, item, business });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.estimateCost = async (req, res) => {
  try {
    const daily = Number(req.body?.dailyBudget);
    const days = Number(req.body?.durationDays);
    if (!Number.isFinite(daily) || daily < MIN_DAILY_BUDGET) {
      return res.status(400).json({ error: `Daily budget must be at least ${MIN_DAILY_BUDGET} NPR` });
    }
    if (!Number.isInteger(days) || days < 1 || days > MAX_DURATION_DAYS) {
      return res.status(400).json({ error: `Duration must be 1-${MAX_DURATION_DAYS} days` });
    }
    const totalCost = daily * days;
    return res.json({ dailyBudget: daily, durationDays: days, totalCost, estimatedImpressions: Math.round(daily * 4 * days) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.initiatePromotion = async (req, res) => {
  try {
    const body = req.body || {};
    if (!['job', 'event', 'business'].includes(body.itemType)) {
      return res.status(400).json({ error: 'Invalid item type' });
    }
    const headline = String(body.headline || '').trim();
    if (headline.length < 3) return res.status(400).json({ error: 'Headline is required' });
    if (!body.ctaType) return res.status(400).json({ error: 'Call-to-action is required' });
    const dailyBudget = Number(body.dailyBudget);
    const durationDays = Number(body.durationDays);
    if (!Number.isFinite(dailyBudget) || dailyBudget < MIN_DAILY_BUDGET) {
      return res.status(400).json({ error: `Daily budget must be at least ${MIN_DAILY_BUDGET} NPR` });
    }
    if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > MAX_DURATION_DAYS) {
      return res.status(400).json({ error: `Duration must be 1-${MAX_DURATION_DAYS} days` });
    }
    if (!['riseup_pay', 'khalti'].includes(body.paymentMethod)) {
      return res.status(400).json({ error: 'Invalid payment method' });
    }

    const ownedBusiness = await getOwnedBusiness(req.userId);
    if (!ownedBusiness) return res.status(403).json({ error: 'Register a business first' });
    const item = await verifyItem(req.userId, body.itemType, body.itemRef, ownedBusiness._id);
    if (!item) return res.status(404).json({ error: 'Item not found or not yours' });

    const startsAt = new Date();
    const endsAt = new Date(startsAt.getTime() + durationDays * 24 * 60 * 60 * 1000);
    const totalCost = dailyBudget * durationDays;
    const promotion = await Promotion.create({
      business: ownedBusiness._id,
      createdBy: req.userId,
      itemType: body.itemType,
      itemRef: body.itemRef,
      headline: headline.slice(0, 80),
      body: String(body.body || '').trim().slice(0, 300),
      ctaType: body.ctaType,
      ctaUrl: String(body.ctaUrl || '').trim().slice(0, 300),
      ctaValue: String(body.ctaValue || '').trim().slice(0, 200),
      goal: body.goal || 'awareness',
      audience: {
        locations: Array.isArray(body.audience?.locations) ? body.audience.locations.slice(0, 10) : [],
        ageMin: Number(body.audience?.ageMin) || 18,
        ageMax: Number(body.audience?.ageMax) || 65,
      },
      dailyBudget,
      durationDays,
      totalCost,
      startsAt,
      endsAt,
      schedule: body.schedule || { mode: 'continuous' },
      paymentMethod: body.paymentMethod,
      paymentStatus: 'pending',
      status: 'draft',
    });

    if (body.paymentMethod === 'riseup_pay') {
      const debited = await User.findOneAndUpdate(
        { _id: req.userId, coins: { $gte: totalCost } },
        { $inc: { coins: -totalCost } },
        { new: true }
      );
      if (!debited) {
        await Promotion.deleteOne({ _id: promotion._id });
        return res.status(400).json({ error: 'Insufficient NXC balance' });
      }
      promotion.paymentStatus = 'paid';
      promotion.paymentRef = `nxc_${promotion._id}`;
      promotion.status = 'active';
      await promotion.save();
      const post = await createPromotedPost(promotion, ownedBusiness, item, req.userId);
      promotion.post = post._id;
      await promotion.save();
      return res.json({ success: true, promotionId: promotion._id, paymentMethod: 'riseup_pay', post });
    }

    const secret = process.env.KHALTI_SECRET_KEY;
    if (!secret) {
      await Promotion.deleteOne({ _id: promotion._id });
      return res.status(500).json({ error: 'Khalti not configured' });
    }
    const base = process.env.KHALTI_API_BASE || 'https://dev.khalti.com/api/v2';
    const returnUrl = process.env.KHALTI_PROMOTION_RETURN_URL || 'http://localhost:5173/business/promote/khalti/return';
    const user = await User.findById(req.userId).select('name email mobile');
    const phone = String(user?.mobile || '').replace(/\D/g, '').slice(-10) || '9800000000';
    const response = await fetch(`${base}/epayment/initiate/`, {
      method: 'POST',
      headers: { Authorization: `key ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        return_url: returnUrl,
        website_url: process.env.KHALTI_WEBSITE_URL || process.env.FRONTEND_URL || 'http://localhost:5173',
        amount: totalCost * 100,
        purchase_order_id: `promo_${promotion._id}`,
        purchase_order_name: `Promotion ${headline}`,
        customer_info: { name: user?.name || 'Business Owner', email: user?.email, phone },
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.payment_url) {
      await Promotion.deleteOne({ _id: promotion._id });
      return res.status(502).json({ error: data?.detail || 'Khalti initiate failed' });
    }
    promotion.paymentRef = data.pidx;
    await promotion.save();
    return res.json({ success: true, promotionId: promotion._id, paymentMethod: 'khalti', payment_url: data.payment_url, pidx: data.pidx });
  } catch (err) {
    console.error('initiatePromotion error:', err);
    return res.status(500).json({ error: err.message });
  }
};

exports.confirmKhaltiPromotion = async (req, res) => {
  try {
    const pidx = String(req.body?.pidx || '').trim();
    if (!pidx) return res.status(400).json({ error: 'pidx required' });
    const promotion = await Promotion.findOne({ paymentRef: pidx, createdBy: req.userId });
    if (!promotion) return res.status(404).json({ error: 'Promotion not found' });
    if (promotion.paymentStatus === 'paid') {
      return res.json({ success: true, already: true, promotionId: promotion._id });
    }
    const secret = process.env.KHALTI_SECRET_KEY;
    const base = process.env.KHALTI_API_BASE || 'https://dev.khalti.com/api/v2';
    const response = await fetch(`${base}/epayment/lookup/`, {
      method: 'POST',
      headers: { Authorization: `key ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pidx }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.status !== 'Completed') {
      promotion.paymentStatus = 'failed';
      await promotion.save();
      return res.status(400).json({ error: 'Payment not completed' });
    }
    promotion.paymentStatus = 'paid';
    promotion.status = 'active';
    await promotion.save();
    if (!promotion.post) {
      const business = await Business.findById(promotion.business);
      let item = bodyItemFallback(business);
      if (promotion.itemType === 'job') item = await Job.findById(promotion.itemRef);
      if (promotion.itemType === 'event') item = await Event.findById(promotion.itemRef);
      const post = await createPromotedPost(promotion, business, item, promotion.createdBy);
      promotion.post = post._id;
      await promotion.save();
    }
    return res.json({ success: true, promotionId: promotion._id, status: 'active' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

function bodyItemFallback(business) {
  return business;
}

exports.myPromotions = async (req, res) => {
  try {
    const business = await getOwnedBusiness(req.userId);
    if (!business) return res.json([]);
    const list = await Promotion.find({ business: business._id })
      .sort({ createdAt: -1 })
      .populate('itemRef')
      .lean();
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getPromotion = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid promotion id' });
    }
    const promotion = await Promotion.findOne({ _id: req.params.id, createdBy: req.userId })
      .populate('business', 'brandName logoUrl')
      .populate('itemRef');
    if (!promotion) return res.status(404).json({ error: 'Promotion not found' });
    return res.json(promotion);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
