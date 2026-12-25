// server/models/Feedback.js
const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    type: {
      type: String,
      enum: ['bug', 'feature', 'review', 'general'],
      default: 'general',
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    rating: { type: Number, min: 1, max: 5, default: null },
    attachmentUrl: { type: String, default: null },

    // Admin-assigned
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },

    status: {
      type: String,
      enum: ['New', 'Accepted', 'Rejected', 'Already Reported'],
      default: 'New',
    },

    // Reward + review metadata
    rewardNXC: { type: Number, default: 0 },        // 0 until accepted; 5 when accepted
    rewardedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date, default: null },
    adminNotes: { type: String, default: '' },

    // Audit
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Feedback || mongoose.model('Feedback', feedbackSchema);