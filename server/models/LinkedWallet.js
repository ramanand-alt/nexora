const mongoose = require('mongoose');

const linkedWalletSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: {
      type: String,
      enum: ['khalti', 'esewa', 'imepay', 'bank'],
      required: true,
    },
    label: { type: String, trim: true, maxlength: 60 },
    accountName: { type: String, trim: true, maxlength: 120 },
    accountNumber: { type: String, trim: true, maxlength: 30, select: false },
    bankName: { type: String, trim: true, maxlength: 120 },
    branchName: { type: String, trim: true, maxlength: 120 },
    maskedAccount: { type: String, maxlength: 20 },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

linkedWalletSchema.index({ user: 1, provider: 1 });
linkedWalletSchema.index({ user: 1, isDefault: 1 });

module.exports =
  mongoose.models.LinkedWallet || mongoose.model('LinkedWallet', linkedWalletSchema);
