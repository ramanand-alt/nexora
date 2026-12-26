const mongoose = require('mongoose');

const profileViewSchema = new mongoose.Schema({
  viewedUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  viewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  source: {
    type: String,
    enum: ['profile_link', 'post', 'comment', 'search', 'direct'],
    default: 'direct',
  },
  createdAt: { type: Date, default: Date.now },
});

profileViewSchema.index({ viewedUser: 1, viewer: 1, createdAt: -1 });
profileViewSchema.index({ viewedUser: 1, createdAt: -1 });

module.exports =
  mongoose.models.ProfileView ||
  mongoose.model('ProfileView', profileViewSchema);
