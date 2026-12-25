const mongoose = require('mongoose');
const Promotion = require('../models/Promotion');
const Business = require('../models/Business');
const Job = require('../models/Job');
const Event = require('../models/Event');
const Post = require('../models/Post');
const User = require('../models/User');
const Pricing = require('../models/Pricing');
const PaymentRequest = require('../models/PaymentRequest');
const { getBusinessAccess, hasPermission } = require('../utils/businessAccess');
const { requestKhalti, getKhaltiErrorResponse } = require('../utils/khalti');

const pricingKeyMap = {
  job: 'job_promotion',
  event: 'event_promotion',
  business: 'business_promotion',
};

async function getPromotionPricing(itemType) {
  return Pricing.findOne({ key: pricingKeyMap[itemType], active: true });
}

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

async function activatePromotedItem(promotion) {
  if (promotion.itemType === 'job') {
    await Job.updateOne(
      { _id: promotion.itemRef },
      { $set: { promoted: true, promotedUntil: promotion.endsAt } }
    );
  } else if (promotion.itemType === 'event') {
    await Event.updateOne(
      { _id: promotion.itemRef },
      { $set: { promoted: true, promotedUntil: promotion.endsAt } }
    );
  } else if (promotion.itemType === 'business') {
    await Business.updateOne(
      { _id: promotion.itemRef },
      { $set: { boosted: true, boostedUntil: promotion.endsAt } }
    );
  }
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
    const itemType = String(req.body?.itemType || 'job');
    const pricing = await getPromotionPricing(itemType);
    if (!pricing) return res.status(500).json({ error: 'Promotion pricing is not configured' });
    const days = Number(req.body?.durationDays);
    if (!Number.isInteger(days) || days < pricing.minDays || days > pricing.maxDays) {
      return res.status(400).json({ error: `Duration must be ${pricing.minDays}-${pricing.maxDays} days` });
    }
    const original = pricing.basePricePerDay * days;
    const afterDiscount = original * (1 - pricing.discountPercent / 100);
    const vatAmount = afterDiscount * pricing.vatPercent / 100;
    const totalCost = Math.round((afterDiscount + vatAmount) * 100) / 100;
    return res.json({
      dailyBudget: pricing.basePricePerDay,
      durationDays: days,
      minDays: pricing.minDays,
      maxDays: pricing.maxDays,
      totalCost,
      estimatedImpressions: Math.round(pricing.basePricePerDay * 4 * days),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.promoteDraft = async (req, res) => {
  try {
    const body = req.body || {};
    if (!['job', 'event', 'business'].includes(body.itemType)) {
      return res.status(400).json({ error: 'Invalid item type' });
    }
    const headline = String(body.headline || '').trim();
    if (headline.length < 3) return res.status(400).json({ error: 'Headline is required' });
    if (!body.ctaType) return res.status(400).json({ error: 'Call-to-action is required' });
    const pricing = await getPromotionPricing(body.itemType);
    if (!pricing) return res.status(500).json({ error: 'Promotion pricing is not configured' });
    const days = Number(body.days);
    if (!Number.isInteger(days) || days < pricing.minDays || days > pricing.maxDays) {
      return res.status(400).json({ error: `Duration must be between ${pricing.minDays} and ${pricing.maxDays} days` });
    }

    const business = await getOwnedBusiness(req.userId);
    if (!business) return res.status(403).json({ error: 'Register a business first' });
    const item = await verifyItem(req.userId, body.itemType, body.itemRef, business._id);
    if (!item) return res.status(404).json({ error: 'Item not found or not yours' });

    const original = pricing.basePricePerDay * days;
    const afterDiscount = original * (1 - pricing.discountPercent / 100);
    const vatAmount = afterDiscount * pricing.vatPercent / 100;
    const totalCost = Math.round((afterDiscount + vatAmount) * 100) / 100;
    const now = new Date();

    const promotion = await Promotion.create({
      business: business._id,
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
      dailyBudget: pricing.basePricePerDay,
      durationDays: days,
      totalCost,
      startsAt: now,
      endsAt: new Date(now.getTime() + days * 24 * 60 * 60 * 1000),
      schedule: body.schedule || { mode: 'continuous' },
      paymentMethod: 'riseup_pay',
      paymentStatus: 'pending',
      status: 'draft',
    });

    return res.status(201).json({ success: true, promotionId: promotion._id, totalCost });
  } catch (err) {
    console.error('promoteDraft error:', err);
    return res.status(500).json({ error: err.message });
  }
};

exports.payPromotion = async (req, res) => {
  try {
    const { promotionId, paymentMethod } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(promotionId)) {
      return res.status(400).json({ error: 'Invalid promotion id' });
    }
    if (!['riseup_pay', 'khalti'].includes(paymentMethod)) {
      return res.status(400).json({ error: 'Invalid payment method' });
    }

    const promotion = await Promotion.findOne({ _id: promotionId, createdBy: req.userId });
    if (!promotion) return res.status(404).json({ error: 'Promotion not found' });
    if (promotion.paymentStatus === 'paid') {
      return res.json({ success: true, already: true, paymentMethod: promotion.paymentMethod });
    }

    const business = await getOwnedBusiness(req.userId);
    let item = business;
    if (promotion.itemType === 'job') item = await Job.findById(promotion.itemRef);
    if (promotion.itemType === 'event') item = await Event.findById(promotion.itemRef);

    if (paymentMethod === 'riseup_pay') {
      const debited = await User.findOneAndUpdate(
        { _id: req.userId, coins: { $gte: promotion.totalCost } },
        { $inc: { coins: -promotion.totalCost } },
        { new: true }
      );
      if (!debited) return res.status(400).json({ error: 'Insufficient NXC balance' });

      const startsAt = new Date();
      promotion.paymentMethod = 'riseup_pay';
      promotion.paymentStatus = 'paid';
      promotion.paymentRef = `nxc_${promotion._id}`;
      promotion.status = 'active';
      promotion.startsAt = startsAt;
      promotion.endsAt = new Date(startsAt.getTime() + promotion.durationDays * 24 * 60 * 60 * 1000);
      await promotion.save();
      await activatePromotedItem(promotion);

      if (!promotion.post) {
        const post = await createPromotedPost(promotion, business, item, req.userId);
        promotion.post = post._id;
        await promotion.save();
      }
      await PaymentRequest.updateOne(
        { user: req.userId, purpose: 'promotion', promotion: promotion._id, method: 'riseup_pay' },
        {
          $setOnInsert: {
            user: req.userId,
            purpose: 'promotion',
            amount: promotion.totalCost,
            method: 'riseup_pay',
            status: 'approved',
            promotion: promotion._id,
            transactionRef: promotion.paymentRef,
            reviewedAt: new Date(),
          },
        },
        { upsert: true }
      );
      return res.json({ success: true, paymentMethod: 'riseup_pay', promotionId: promotion._id });
    }

    const secret = process.env.KHALTI_SECRET_KEY;
    if (!secret) return res.status(500).json({ error: 'Khalti not configured' });
    const base = process.env.KHALTI_API_BASE || 'https://dev.khalti.com/api/v2';
    const returnUrl = process.env.KHALTI_PROMOTION_RETURN_URL || 'http://localhost:5173/business/promote/khalti/return';
    const user = await User.findById(req.userId).select('name email mobile');
    const phone = String(user?.mobile || '').replace(/\D/g, '').slice(-10) || '9800000000';
    const amountPaisa = Math.round(promotion.totalCost * 100);

    let response;
    try {
      response = await requestKhalti(`${base}/epayment/initiate/`, {
        method: 'POST',
        headers: { Authorization: `key ${secret}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          return_url: returnUrl,
          website_url: process.env.KHALTI_WEBSITE_URL || process.env.FRONTEND_URL || 'http://localhost:5173',
          amount: amountPaisa,
          purchase_order_id: `promo_${promotion._id}`,
          purchase_order_name: `Promotion ${promotion.headline}`,
          customer_info: { name: user?.name || 'Business Owner', email: user?.email, phone },
        }),
      });
    } catch (error) {
      console.error('Khalti initiation request failed:', error);
      return res.status(502).json(getKhaltiErrorResponse(
        error,
        'Khalti is currently unreachable. Please try Riseup Pay or retry in a moment.'
      ));
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.payment_url) {
      return res.status(502).json({
        error: data?.detail || 'Payment gateway error. Please try again.',
        code: 'KHALTI_ERROR',
      });
    }

    promotion.paymentMethod = 'khalti';
    promotion.paymentRef = data.pidx;
    await promotion.save();
    return res.json({ success: true, paymentMethod: 'khalti', payment_url: data.payment_url, pidx: data.pidx });
  } catch (err) {
    console.error('payPromotion error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// Backward-compatible wrapper for older clients.
exports.initiatePromotion = exports.payPromotion;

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
    let response;
    try {
      response = await requestKhalti(`${base}/epayment/lookup/`, {
        method: 'POST',
        headers: { Authorization: `key ${secret}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ pidx }),
      });
    } catch (error) {
      console.error('Khalti verification request failed:', error);
      return res.status(502).json(getKhaltiErrorResponse(error));
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.status !== 'Completed') {
      promotion.paymentStatus = 'failed';
      await promotion.save();
      return res.status(400).json({ error: 'Payment not completed' });
    }
    const startsAt = new Date();
    promotion.paymentStatus = 'paid';
    promotion.status = 'active';
    promotion.startsAt = startsAt;
    promotion.endsAt = new Date(startsAt.getTime() + promotion.durationDays * 24 * 60 * 60 * 1000);
    await promotion.save();
    await activatePromotedItem(promotion);
    if (!promotion.post) {
      const business = await Business.findById(promotion.business);
      let item = bodyItemFallback(business);
      if (promotion.itemType === 'job') item = await Job.findById(promotion.itemRef);
      if (promotion.itemType === 'event') item = await Event.findById(promotion.itemRef);
      const post = await createPromotedPost(promotion, business, item, promotion.createdBy);
      promotion.post = post._id;
      await promotion.save();
    }
    await PaymentRequest.updateOne(
      { user: req.userId, purpose: 'promotion', promotion: promotion._id, method: 'khalti' },
      {
        $setOnInsert: {
          user: req.userId,
          purpose: 'promotion',
          amount: promotion.totalCost,
          method: 'khalti',
          status: 'approved',
          promotion: promotion._id,
          transactionRef: promotion.paymentRef || pidx,
          reviewedAt: new Date(),
        },
      },
      { upsert: true }
    );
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
