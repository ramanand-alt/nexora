const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  key: { type: String, enum: ['free', 'plus', 'premium'], required: true, unique: true },
  name: { type: String, required: true },
  priceMonthly: { type: Number, default: 0 },
  priceYearly: { type: Number, default: 0 },
  currency: { type: String, default: 'NPR' },
  features: [{ type: String }],
  limits: {
    postsPerDay: { type: Number, default: 50 },
    applicationsPerDay: { type: Number, default: 20 },
    promotionsPerMonth: { type: Number, default: 0 },
    creditsMonthly: { type: Number, default: 0 },
  },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.models.Plan || mongoose.model('Plan', planSchema);
