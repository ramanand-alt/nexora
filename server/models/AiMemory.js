const mongoose = require('mongoose');

const aiMemorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: {
      type: String,
      enum: ['preference', 'interest', 'skill', 'goal', 'project', 'learning', 'fact'],
      required: true,
    },
    key: { type: String, trim: true, maxlength: 120 },
    value: { type: String, trim: true, maxlength: 1000, required: true },
    source: { type: String, enum: ['user', 'assistant'], default: 'user' },
    confidence: { type: Number, min: 0, max: 1, default: 0.8 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

aiMemorySchema.index({ user: 1, kind: 1, active: 1 });
aiMemorySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.models.AiMemory || mongoose.model('AiMemory', aiMemorySchema);
