const Plan = require('../models/Plan');
const User = require('../models/User');
const PaymentRequest = require('../models/PaymentRequest');
const SiteConfig = require('../models/SiteConfig');

function activePlanFor(user) {
  if (user.planExpiresAt && new Date() > new Date(user.planExpiresAt)) return 'free';
  return user.plan || 'free';
}

exports.getPlans = async (_req, res) => {
  try {
    const plans = await Plan.find({ active: true }).sort({ priceMonthly: 1 }).lean();
    return res.json(plans);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getMyPlan = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('plan planExpiresAt planStartedAt');
    if (!user) return res.status(404).json({ error: 'User not found' });
    const activePlan = activePlanFor(user);
    const planDoc = await Plan.findOne({ key: activePlan }).lean();
    return res.json({
      plan: activePlan,
      expiresAt: user.planExpiresAt,
      startedAt: user.planStartedAt,
      planDoc,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.subscribe = async (req, res) => {
  try {
    const { planKey, billing = 'monthly', paymentMethod = 'riseup_pay' } = req.body || {};
    if (!['plus', 'premium'].includes(planKey)) {
      return res.status(400).json({ error: 'Invalid plan' });
    }
    const plan = await Plan.findOne({ key: planKey, active: true });
    if (!plan) return res.status(404).json({ error: 'Plan not found' });

    const price = billing === 'yearly' ? plan.priceYearly : plan.priceMonthly;
    const durationMs = billing === 'yearly'
      ? 365 * 24 * 60 * 60 * 1000
      : 30 * 24 * 60 * 60 * 1000;

    if (paymentMethod === 'riseup_pay') {
      const debited = await User.findOneAndUpdate(
        { _id: req.userId, coins: { $gte: price } },
        { $inc: { coins: -price } },
        { new: true }
      );
      if (!debited) return res.status(400).json({ error: 'Insufficient NXC balance' });
    } else if (paymentMethod !== 'khalti') {
      return res.status(400).json({ error: 'Unsupported payment method' });
    }

    const expiresAt = new Date(Date.now() + durationMs);
    await User.findByIdAndUpdate(req.userId, {
      $set: { plan: planKey, planStartedAt: new Date(), planExpiresAt: expiresAt },
    });
    const existingPayment = await PaymentRequest.findOne({
      user: req.userId,
      purpose: 'plan',
      planKey,
      billing,
      method: paymentMethod,
      status: 'approved',
    });
    if (!existingPayment) {
      await PaymentRequest.create({
        user: req.userId,
        purpose: 'plan',
        planKey,
        billing,
        amount: price,
        method: paymentMethod,
        status: 'approved',
        transactionRef: `${paymentMethod}_${planKey}_${Date.now()}`,
        reviewedAt: new Date(),
      });
    }
    return res.json({ success: true, plan: planKey, expiresAt });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.initiateQrPayment = async (req, res) => {
  try {
    const { planKey, billing = 'monthly' } = req.body || {};
    if (!['plus', 'premium'].includes(planKey)) {
      return res.status(400).json({ error: 'Invalid plan' });
    }
    if (!['monthly', 'yearly'].includes(billing)) {
      return res.status(400).json({ error: 'Invalid billing cycle' });
    }

    const plan = await Plan.findOne({ key: planKey, active: true });
    if (!plan) return res.status(404).json({ error: 'Plan not found' });

    const amount = billing === 'yearly' ? plan.priceYearly : plan.priceMonthly;
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'This plan has no price set' });
    }

    let paymentRequest = await PaymentRequest.findOne({
      user: req.userId,
      purpose: 'plan',
      planKey,
      billing,
      method: 'qr',
      status: { $in: ['pending', 'under_review'] },
    });

    if (!paymentRequest) {
      paymentRequest = await PaymentRequest.create({
        user: req.userId,
        purpose: 'plan',
        planKey,
        billing,
        amount,
        method: 'qr',
        status: 'pending',
      });
    }

    const config = await SiteConfig.findOne({ key: 'qr_payment' }).lean();
    return res.status(paymentRequest.createdAt ? 201 : 200).json({
      success: true,
      paymentRequestId: paymentRequest._id,
      amount,
      existing: Boolean(paymentRequest.receiptUrl),
      qr: config ? {
        qrCodeUrl: config.qrCodeUrl,
        accountName: config.qrAccountName,
        accountNumber: config.qrAccountNumber,
        bankName: config.qrBankName,
        instructions: config.instructions,
      } : null,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.submitQrReceipt = async (req, res) => {
  try {
    const { paymentRequestId, receiptUrl, receiptType, userNote } = req.body || {};
    if (!paymentRequestId || !receiptUrl) {
      return res.status(400).json({ error: 'Receipt URL is required' });
    }
    const paymentRequest = await PaymentRequest.findOne({
      _id: paymentRequestId,
      user: req.userId,
      method: 'qr',
    });
    if (!paymentRequest) return res.status(404).json({ error: 'Payment request not found' });
    if (paymentRequest.status === 'approved') {
      return res.status(400).json({ error: 'Already approved' });
    }

    paymentRequest.receiptUrl = receiptUrl;
    paymentRequest.receiptType = receiptType || '';
    paymentRequest.userNote = String(userNote || '').slice(0, 300);
    paymentRequest.status = 'under_review';
    paymentRequest.submittedAt = new Date();
    await paymentRequest.save();
    return res.json({ success: true, status: paymentRequest.status });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getPaymentStatus = async (req, res) => {
  try {
    const paymentRequest = await PaymentRequest.findOne({
      _id: req.params.id,
      user: req.userId,
    });
    if (!paymentRequest) {
      return res.status(404).json({ error: 'Payment request not found' });
    }
    return res.json({
      status: paymentRequest.status,
      transactionRef: paymentRequest.transactionRef || null,
      reviewedAt: paymentRequest.reviewedAt || null,
      reviewNote: paymentRequest.reviewNote || null,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
