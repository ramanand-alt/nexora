const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', default: null },
    authorType: { type: String, enum: ['user', 'business'], default: 'user' },
    content: { type: String, default: '' },
    viewers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
      select: false,
    },
    mediaUrl: { type: String },
    mediaUrls: [{ type: String }],
    mediaType: { type: String, enum: ['image', 'video', 'pdf', 'none'], default: 'none' },
    promoted: { type: Boolean, default: false },
    promotedType: { type: String, enum: ['job', 'event', 'business', null], default: null },
    promotedRef: { type: mongoose.Schema.Types.ObjectId, default: null },

    // ✅ NEW FIELD
    visibility: {
      type: String,
      enum: ['public', 'private', 'companions'],
      default: 'public',
    },

    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    saves: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      text: { type: String, required: true },
      likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      replies: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      }],
      createdAt: { type: Date, default: Date.now },
    }],
    shares: { type: Number, default: 0 },
    views: { type: Number, default: 0 }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, result) {
        delete result.viewers;
        return result;
      },
    },
  }
);

postSchema.index({ business: 1, createdAt: -1 });

module.exports = mongoose.models.Post || mongoose.model('Post', postSchema);