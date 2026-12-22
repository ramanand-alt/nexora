const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  itemType: { type: String, enum: ['job', 'event', 'business'], required: true },
  itemRef: { type: mongoose.Schema.Types.ObjectId, required: true },
  headline: { type: String, trim: true, maxlength: 80, required: true },
  body: { type: String, trim: true, maxlength: 300, default: '' },
  ctaType: {
    type: String,
    enum: ['apply_now', 'learn_more', 'call_now', 'message', 'visit_website', 'register'],
    required: true,
  },
  ctaUrl: { type: String, trim: true, default: '' },
  ctaValue: { type: String, trim: true, default: '' },
  goal: {
    type: String,
    enum: ['applications', 'awareness', 'traffic', 'messages', 'registrations'],
    default: 'awareness',
  },
  audience: {
    locations: [{ type: String, trim: true }],
    ageMin: { type: Number, min: 13, max: 100, default: 18 },
    ageMax: { type: Number, min: 13, max: 100, default: 65 },
  },
  dailyBudget: { type: Number, required: true, min: 50 },
  durationDays: { type: Number, required: true, min: 1, max: 90 },
  totalCost: { type: Number, required: true, min: 0 },
  startsAt: { type: Date, default: Date.now },
  endsAt: { type: Date, required: true },
  schedule: {
    mode: { type: String, enum: ['continuous', 'business_hours'], default: 'continuous' },
    businessHoursStart: { type: String, default: '09:00' },
    businessHoursEnd: { type: String, default: '18:00' },
  },
  paymentMethod: { type: String, enum: ['riseup_pay', 'khalti'], required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  paymentRef: { type: String, default: '' },
  status: { type: String, enum: ['draft', 'active', 'paused', 'completed', 'cancelled'], default: 'draft' },
  impressions: { type: Number, default: 0 },
  clicks: { type: Number, default: 0 },
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', default: null },
}, { timestamps: true });

promotionSchema.index({ status: 1, endsAt: 1 });
promotionSchema.index({ business: 1, createdAt: -1 });

module.exports = mongoose.models.Promotion || mongoose.model('Promotion', promotionSchema);
