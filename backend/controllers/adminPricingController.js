const Plan = require('../models/Plan');
const Pricing = require('../models/Pricing');
const SiteConfig = require('../models/SiteConfig');
const PaymentRequest = require('../models/PaymentRequest');
const User = require('../models/User');

exports.getPlans = async (_req, res) => {
  try {
    return res.json(await Plan.find().sort({ priceMonthly: 1 }));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const plan = await Plan.findOne({ key: req.params.key });
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    const { priceMonthly, priceYearly, features, limits, name, active } = req.body || {};
    if (priceMonthly !== undefined) plan.priceMonthly = Number(priceMonthly);
    if (priceYearly !== undefined) plan.priceYearly = Number(priceYearly);
    if (name !== undefined) plan.name = String(name);
    if (Array.isArray(features)) plan.features = features;
    if (limits && typeof limits === 'object') {
      const currentLimits = plan.limits?.toObject ? plan.limits.toObject() : (plan.limits || {});
      plan.limits = { ...currentLimits, ...limits };
    }
    if (active !== undefined) plan.active = Boolean(active);
    await plan.save();
    return res.json(plan);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getPricing = async (_req, res) => {
  try {
    return res.json(await Pricing.find().sort({ key: 1 }));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.updatePricing = async (req, res) => {
  try {
    const pricing = await Pricing.findOne({ key: req.params.key });
    if (!pricing) return res.status(404).json({ error: 'Pricing entry not found' });
    const {
      basePricePerDay,
      discountPercent,
      vatPercent,
      minDays,
      maxDays,
      label,
      active,
    } = req.body || {};
    if (basePricePerDay !== undefined) pricing.basePricePerDay = Number(basePricePerDay);
    if (discountPercent !== undefined) pricing.discountPercent = Number(discountPercent);
    if (vatPercent !== undefined) pricing.vatPercent = Number(vatPercent);
    if (minDays !== undefined) pricing.minDays = Number(minDays);
    if (maxDays !== undefined) pricing.maxDays = Number(maxDays);
    if (label !== undefined) pricing.label = String(label);
    if (active !== undefined) pricing.active = Boolean(active);
    await pricing.save();
    return res.json(pricing);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getQrConfig = async (_req, res) => {
  try {
    let config = await SiteConfig.findOne({ key: 'qr_payment' });
    if (!config) config = await SiteConfig.create({ key: 'qr_payment' });
    return res.json(config);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.updateQrConfig = async (req, res) => {
  try {
    const {
      qrCodeUrl,
      qrAccountName,
      qrAccountNumber,
      qrBankName,
      instructions,
      supportEmail,
      supportPhone,
    } = req.body || {};
    const config = await SiteConfig.findOneAndUpdate(
      { key: 'qr_payment' },
      {
        $set: {
          qrCodeUrl,
          qrAccountName,
          qrAccountNumber,
          qrBankName,
          instructions,
          supportEmail,
          supportPhone,
        },
      },
      { new: true, upsert: true }
    );
    return res.json(config);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.listPaymentRequests = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.method) filter.method = req.query.method;
    if (req.query.purpose) filter.purpose = req.query.purpose;
    const list = await PaymentRequest.find(filter)
      .populate('user', 'name email profileImageUrl')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getPaymentRequest = async (req, res) => {
  try {
    const pr = await PaymentRequest.findById(req.params.id)
      .populate('user', 'name email profileImageUrl coins plan')
      .populate('reviewedBy', 'name email');
    if (!pr) return res.status(404).json({ error: 'Payment request not found' });
    return res.json(pr);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.approvePaymentRequest = async (req, res) => {
  try {
    const { transactionRef, reviewNote = '' } = req.body || {};
    if (!transactionRef || !String(transactionRef).trim()) {
      return res.status(400).json({ error: 'Transaction reference code is required to approve' });
    }

    const pr = await PaymentRequest.findById(req.params.id);
    if (!pr) return res.status(404).json({ error: 'Payment request not found' });
    if (pr.status === 'approved') return res.status(400).json({ error: 'Already approved' });

    pr.status = 'approved';
    pr.transactionRef = String(transactionRef).trim().slice(0, 200);
    pr.reviewedBy = req.adminId;
    pr.reviewedAt = new Date();
    pr.reviewNote = String(reviewNote || '').slice(0, 500);
    await pr.save();

    if (pr.purpose === 'plan' && pr.planKey) {
      const Plan = require('../models/Plan');
      const plan = await Plan.findOne({ key: pr.planKey });
      if (!plan) return res.status(404).json({ error: 'Plan not found' });
      const durationMs = pr.billing === 'yearly'
        ? 365 * 24 * 60 * 60 * 1000
        : 30 * 24 * 60 * 60 * 1000;
      await User.findByIdAndUpdate(pr.user, {
        $set: {
          plan: pr.planKey,
          planStartedAt: new Date(),
          planExpiresAt: new Date(Date.now() + durationMs),
        },
      });
    } else if (pr.purpose === 'promotion' && pr.promotion) {
      const Promotion = require('../models/Promotion');
      const promotion = await Promotion.findById(pr.promotion);
      if (promotion) {
        promotion.paymentStatus = 'paid';
        promotion.paymentMethod = 'qr';
        promotion.paymentRef = pr.transactionRef;
        promotion.status = 'active';
        promotion.startsAt = new Date();
        promotion.endsAt = new Date(Date.now() + promotion.durationDays * 24 * 60 * 60 * 1000);
        await promotion.save();

        const Job = require('../models/Job');
        const Event = require('../models/Event');
        const Business = require('../models/Business');
        if (promotion.itemType === 'job') {
          await Job.updateOne({ _id: promotion.itemRef }, { $set: { promoted: true, promotedUntil: promotion.endsAt } });
        } else if (promotion.itemType === 'event') {
          await Event.updateOne({ _id: promotion.itemRef }, { $set: { promoted: true, promotedUntil: promotion.endsAt } });
        } else if (promotion.itemType === 'business') {
          await Business.updateOne({ _id: promotion.itemRef }, { $set: { boosted: true, boostedUntil: promotion.endsAt } });
        }
      }
    }

    await User.findByIdAndUpdate(pr.user, {
      $push: {
        notifications: {
          type: 'system',
          sender: req.adminId,
          message: `Your payment has been approved. ${pr.purpose === 'plan' ? `Your ${pr.planKey} plan is now active.` : 'Your purchase is now active.'}`,
          targetType: 'wallet',
          isRead: false,
          createdAt: new Date(),
        },
      },
    });

    return res.json({ success: true, paymentRequest: pr });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.rejectPaymentRequest = async (req, res) => {
  try {
    const { reviewNote = '' } = req.body || {};
    const pr = await PaymentRequest.findById(req.params.id);
    if (!pr) return res.status(404).json({ error: 'Payment request not found' });
    if (pr.status === 'approved') return res.status(400).json({ error: 'Already approved' });

    pr.status = 'rejected';
    pr.reviewedBy = req.adminId;
    pr.reviewedAt = new Date();
    pr.reviewNote = String(reviewNote || '').slice(0, 500);
    await pr.save();

    await User.findByIdAndUpdate(pr.user, {
      $push: {
        notifications: {
          type: 'system',
          sender: req.adminId,
          message: `Your payment was rejected.${reviewNote ? ` Reason: ${String(reviewNote).slice(0, 500)}` : ''}`,
          targetType: 'wallet',
          isRead: false,
          createdAt: new Date(),
        },
      },
    });

    return res.json({ success: true, paymentRequest: pr });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
