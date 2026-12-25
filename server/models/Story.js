const mongoose = require('mongoose');

const storySchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  viewers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  mediaUrl: { type: String, required: true },
  mediaType: { type: String, enum: ['image', 'video'], required: true },
  visibility: { type: String, enum: ['public', 'friends'], default: 'public' },
  createdAt: { type: Date, default: Date.now, expires: '24h' } // <-- Auto-delete after 24h
});

module.exports = mongoose.models.Story || mongoose.model('Story', storySchema);