const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, default: '' },
    mediaUrl: { type: String },
    mediaUrls: [{ type: String }],
    mediaType: { type: String, enum: ['image', 'video', 'pdf', 'none'], default: 'none' },
    promoted: { type: Boolean, default: false },
    promotedType: { type: String, enum: ['job', 'event', 'business', null], default: null },
    promotedRef: { type: mongoose.Schema.Types.ObjectId, default: null },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    saves: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      text: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    }],
    shares: { type: Number, default: 0 },
    views: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Post || mongoose.model('Post', postSchema);