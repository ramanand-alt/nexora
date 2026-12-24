const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  judge: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  participant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { strict: false, timestamps: true });

module.exports = mongoose.models.EventScore || mongoose.model('EventScore', scoreSchema);
