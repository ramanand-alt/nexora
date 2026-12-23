const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const LinkedWallet = require('../models/LinkedWallet');
const { pushNotification } = require('../utils/notify');
const { verifyMpin } = require('./mpinController');
const { requestKhalti, getKhaltiErrorResponse } = require('../utils/khalti');

const KHALTI_BASE = process.env.KHALTI_API_BASE || 'https://dev.khalti.com/api/v2';
const KHALTI_SECRET = process.env.KHALTI_SECRET_KEY;
const RETURN_URL =
  process.env.KHALTI_RETURN_URL ||
  `${process.env.FRONTEND_URL || 'http://localhost:5173'}/wallet/khalti/return`;
const WEBSITE_URL = process.env.KHALTI_WEBSITE_URL || process.env.FRONTEND_URL || 'http://localhost:5173';
const NPR_TO_NXC = 10;

exports.initiateKhalti = async (req, res) => {
  try {
    if (!KHALTI_SECRET || /^(?:your_|change_|replace_|<)/i.test(KHALTI_SECRET)) {
      return res.status(500).json({
        error: 'Payment Service Temporarily Unavailable',
        detail: 'We are currently working on this to make it available soon...',
      });
    }

    const amountNpr = Number(req.body?.amount);
    if (!Number.isInteger(amountNpr) || amountNpr < 10 || amountNpr > 100000) {
      return res.status(400).json({ error: 'Amount must be between 10 and 100,000 NPR' });
    }

    const amountPaisa = Math.round(amountNpr * 100);
    const user = await User.findById(req.userId).select('name email mobile');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const rawPhone = String(user.mobile || '').replace(/\D/g, '');
    const phone = /^(?:97|98)\d{8}$/.test(rawPhone) ? rawPhone : '9800000000';
    const safeName =
      String(user.name || 'Nexora User')
        .replace(/[^\w\s.'-]/g, '')
        .trim()
        .slice(0, 50) || 'Nexora User';

    const payload = {
      return_url: RETURN_URL,
      website_url: WEBSITE_URL,
      amount: amountPaisa,
      purchase_order_id: `nxc_${req.userId}_${Date.now()}`,
      purchase_order_name: 'Nexora NXC Top-up',
      customer_info: {
        name: safeName,
        email: user.email,
        phone,
      },
    };

    console.log('[Khalti] initiate payload:', JSON.stringify(payload));

    let response;
    try {
      response = await requestKhalti(`${KHALTI_BASE}/epayment/initiate/`, {
        method: 'POST',
        headers: {
          Authorization: `key ${KHALTI_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error('[Khalti] initiate error:', err);
      return res.status(502).json(getKhaltiErrorResponse(err));
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.pidx || !data.payment_url) {
      console.error('[Khalti] initiate failed:', response.status, JSON.stringify(data));
      return res.status(502).json({
        error: 'Khalti rejected the payment request',
        detail: data?.detail || data?.error || 'Could not start Khalti payment',
        code: 'KHALTI_ERROR',
        khaltiStatus: response.status,
      });
    }

    await Transaction.create({
      user: req.userId,
      type: 'load',
      amount: amountNpr * NPR_TO_NXC,
      direction: 'in',
      status: 'pending',
      reference: data.pidx,
      note: `Khalti top-up ${amountNpr} NPR`,
      meta: { pidx: data.pidx, amountPaisa },
    });

    return res.json({ pidx: data.pidx, payment_url: data.payment_url });
  } catch (err) {
    console.error('[Khalti] initiate error:', err);
    return res.status(500).json({ error: err.message || 'Could not start Khalti payment' });
  }
};

exports.verifyKhalti = async (req, res) => {
  try {
    if (!KHALTI_SECRET || /^(?:your_|change_|replace_|<)/i.test(KHALTI_SECRET)) {
      return res.status(500).json({ error: 'Khalti is not configured on the server' });
    }

    const pidx = String(req.body?.pidx || '').trim();
    if (!pidx) return res.status(400).json({ error: 'pidx is required' });

    const tx = await Transaction.findOne({
      reference: pidx,
      user: req.userId,
      type: 'load',
    });
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });

    if (tx.status === 'completed') {
      return res.json({ success: true, already: true, amount: tx.amount });
    }

    let response;
    try {
      response = await requestKhalti(`${KHALTI_BASE}/epayment/lookup/`, {
        method: 'POST',
        headers: {
          Authorization: `key ${KHALTI_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pidx }),
      });
    } catch (err) {
      console.error('[Khalti] lookup error:', err);
      return res.status(502).json(getKhaltiErrorResponse(err));
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error('Khalti lookup failed:', response.status, data);
      tx.status = 'failed';
      await tx.save();
      return res.status(502).json({
        error: data?.detail || 'Could not verify payment',
        code: 'KHALTI_ERROR',
      });
    }

    if (data.status !== 'Completed') {
      tx.status = data.status === 'Pending' ? 'pending' : 'failed';
      tx.meta = { ...tx.meta, khalti: data };
      await tx.save();
      return res.json({ success: false, status: data.status });
    }

    if (Number(data.total_amount || 0) !== Number(tx.meta?.amountPaisa || 0)) {
      tx.status = 'failed';
      await tx.save();
      return res.status(400).json({ error: 'Amount mismatch' });
    }

    const updated = await Transaction.findOneAndUpdate(
      { _id: tx._id, status: 'pending' },
      { $set: { status: 'completed', meta: { ...tx.meta, khalti: data } } },
      { new: true }
    );
    if (!updated) {
      return res.json({ success: true, already: true, amount: tx.amount });
    }

    await User.updateOne({ _id: req.userId }, { $inc: { coins: tx.amount } });
    await pushNotification(
      req.userId,
      {
        type: 'system',
        message: `Your wallet was topped up with ${tx.amount} NXC via Khalti.`,
        targetType: 'wallet',
      },
      null
    );

    return res.json({ success: true, amount: tx.amount, coinsAdded: tx.amount });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.sendCoins = async (req, res) => {
  try {
    const mpin = String(req.body?.mpin || '');
    if (!mpin) return res.status(400).json({ error: 'MPIN is required' });
    if (!(await verifyMpin(req.userId, mpin))) {
      return res.status(401).json({ error: 'Incorrect MPIN' });
    }

    const amount = Number(req.body?.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isInteger(amount)) {
      return res.status(400).json({ error: 'Amount must be a positive whole number' });
    }
    const note = String(req.body?.note || '').trim().slice(0, 200);

    let recipient = null;
    if (req.body?.recipientId && mongoose.Types.ObjectId.isValid(req.body.recipientId)) {
      recipient = await User.findById(req.body.recipientId).select('_id name email');
    } else if (req.body?.recipientEmail) {
      recipient = await User.findOne({
        email: String(req.body.recipientEmail).toLowerCase().trim(),
      }).select('_id name email');
    }
    if (!recipient) return res.status(404).json({ error: 'Recipient not found' });
    if (String(recipient._id) === String(req.userId)) {
      return res.status(400).json({ error: 'You cannot send coins to yourself' });
    }

    const debited = await User.findOneAndUpdate(
      { _id: req.userId, coins: { $gte: amount } },
      { $inc: { coins: -amount } },
      { new: true }
    );
    if (!debited) return res.status(400).json({ error: 'Insufficient balance' });

    try {
      await User.updateOne({ _id: recipient._id }, { $inc: { coins: amount } });
      await Transaction.create([
        {
          user: req.userId,
          type: 'send',
          amount,
          direction: 'out',
          counterparty: recipient._id,
          note,
        },
        {
          user: recipient._id,
          type: 'receive',
          amount,
          direction: 'in',
          counterparty: req.userId,
          note,
        },
      ]);
    } catch (err) {
      await User.updateOne({ _id: req.userId }, { $inc: { coins: amount } });
      await User.updateOne({ _id: recipient._id }, { $inc: { coins: -amount } });
      throw err;
    }

    const sender = await User.findById(req.userId).select('name');
    await pushNotification(
      recipient._id,
      {
        type: 'system',
        sender: req.userId,
        message: `${sender?.name || 'A user'} sent you ${amount} NXC.`,
        targetType: 'wallet',
      },
      null
    );

    return res.json({ success: true, coins: debited.coins, sentTo: recipient.name });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getTransactions = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const list = await Transaction.find({ user: req.userId })
      .populate('counterparty', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.searchUsers = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json([]);
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(escaped, 'i');
    const users = await User.find({
      _id: { $ne: req.userId },
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
      $or: [{ name: rx }, { email: rx }],
    })
      .select('name email profileImageUrl occupation')
      .limit(10)
      .lean();
    return res.json(users);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const LINKED_PROVIDERS = ['khalti', 'esewa', 'imepay', 'bank'];

exports.listLinkedWallets = async (req, res) => {
  try {
    const list = await LinkedWallet.find({ user: req.userId })
      .select('-accountNumber')
      .sort({ isDefault: -1, createdAt: -1 })
      .lean();
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.addLinkedWallet = async (req, res) => {
  try {
    const {
      provider,
      label,
      accountName,
      accountNumber,
      bankName,
      branchName,
      isDefault,
    } = req.body || {};
    if (!LINKED_PROVIDERS.includes(provider)) {
      return res.status(400).json({ error: 'Invalid provider' });
    }

    const normalizedNumber = String(accountNumber || '').trim();
    const doc = {
      user: req.userId,
      provider,
      label: String(label || '').trim().slice(0, 60),
      accountName: String(accountName || '').trim().slice(0, 120),
      accountNumber: normalizedNumber,
      isDefault: Boolean(isDefault),
    };

    if (provider === 'bank') {
      if (!String(bankName || '').trim()) {
        return res.status(400).json({ error: 'Bank name is required for bank accounts' });
      }
      const digits = normalizedNumber.replace(/\D/g, '');
      if (digits.length < 6) {
        return res.status(400).json({ error: 'Enter a valid bank account number' });
      }
      doc.bankName = String(bankName).trim().slice(0, 120);
      doc.branchName = String(branchName || '').trim().slice(0, 120);
      doc.accountNumber = digits;
      doc.maskedAccount = `****${digits.slice(-4)}`;
    } else {
      const digits = normalizedNumber.replace(/\D/g, '');
      if (!/^(?:97|98)\d{8}$/.test(digits)) {
        return res.status(400).json({ error: 'Enter a valid 10-digit wallet number' });
      }
      doc.accountNumber = digits;
      doc.maskedAccount = `****${digits.slice(-4)}`;
    }

    const count = await LinkedWallet.countDocuments({ user: req.userId });
    if (count === 0) doc.isDefault = true;
    if (doc.isDefault) {
      await LinkedWallet.updateMany({ user: req.userId }, { $set: { isDefault: false } });
    }

    const created = await LinkedWallet.create(doc);
    const safe = created.toObject();
    delete safe.accountNumber;
    return res.status(201).json(safe);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.updateLinkedWallet = async (req, res) => {
  try {
    const doc = await LinkedWallet.findOne({ _id: req.params.id, user: req.userId });
    if (!doc) return res.status(404).json({ error: 'Linked wallet not found' });

    if (req.body?.label !== undefined) {
      doc.label = String(req.body.label).trim().slice(0, 60);
    }
    if (req.body?.isDefault !== undefined) {
      if (req.body.isDefault) {
        await LinkedWallet.updateMany({ user: req.userId }, { $set: { isDefault: false } });
      }
      doc.isDefault = Boolean(req.body.isDefault);
    }
    await doc.save();
    const safe = doc.toObject();
    delete safe.accountNumber;
    return res.json(safe);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.removeLinkedWallet = async (req, res) => {
  try {
    const result = await LinkedWallet.deleteOne({
      _id: req.params.id,
      user: req.userId,
    });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Linked wallet not found' });
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
