const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  judge: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  registration: { type: mongoose.Schema.Types.ObjectId, ref: 'EventRegistration' },
  criteria: [{ name: String, maxScore: Number, score: Number }],
  total: { type: Number, default: 0 },
  comment: String,
}, { timestamps: true });

scoreSchema.index({ event: 1, judge: 1, participant: 1 }, { unique: true });

module.exports = mongoose.models.EventScore || mongoose.model('EventScore', scoreSchema);
