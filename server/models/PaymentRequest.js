const mongoose = require('mongoose');

const paymentRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  purpose: {
    type: String,
    enum: ['plan', 'promotion', 'boost', 'wallet_topup'],
    required: true,
  },
  planKey: { type: String, enum: ['plus', 'premium', null], default: null },
  billing: { type: String, enum: ['monthly', 'yearly', null], default: null },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'NPR' },
  method: { type: String, enum: ['qr', 'riseup_pay', 'khalti'], required: true },
  receiptUrl: { type: String, default: '' },
  receiptType: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'under_review', 'approved', 'rejected'],
    default: 'pending',
    index: true,
  },
  transactionRef: { type: String, default: '', trim: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date, default: null },
  reviewNote: { type: String, default: '', maxlength: 500 },
  promotion: { type: mongoose.Schema.Types.ObjectId, ref: 'Promotion' },
  userNote: { type: String, default: '', maxlength: 300 },
  submittedAt: { type: Date, default: Date.now },
}, { timestamps: true });

paymentRequestSchema.index({ status: 1, createdAt: -1 });
paymentRequestSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.models.PaymentRequest || mongoose.model('PaymentRequest', paymentRequestSchema);
