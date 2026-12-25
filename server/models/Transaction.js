const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['load', 'send', 'receive', 'referral', 'earn', 'refund'],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    direction: { type: String, enum: ['in', 'out'], required: true },
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
    counterparty: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reference: { type: String, sparse: true },
    note: { type: String, maxlength: 200 },
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, createdAt: -1 });

module.exports =
  mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
