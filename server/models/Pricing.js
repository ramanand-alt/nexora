const mongoose = require('mongoose');

const pricingSchema = new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  label: { type: String, required: true },
  basePricePerDay: { type: Number, default: 100 },
  discountPercent: { type: Number, default: 20 },
  vatPercent: { type: Number, default: 13 },
  minDays: { type: Number, default: 2 },
  maxDays: { type: Number, default: 30 },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.models.Pricing || mongoose.model('Pricing', pricingSchema);
