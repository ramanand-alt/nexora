const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    isAdmin: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },

    // --- NEW: admin role ---
    adminRole: {
      type: String,
      enum: ['admin', 'superadmin'],
      default: undefined, // undefined for regular users
    },
    // Who created this admin (audit)
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''] },
    dob: { type: Date },
    address: { type: String, trim: true },
    education: { type: String, trim: true },
    occupation: { type: String, trim: true },
    skills: [{ type: String }],
    company: { type: String, trim: true },
    website: { type: String, trim: true },
    // FIX from earlier review: sparse so multiple users w/o code are OK
    referralCode: { type: String, trim: true, unique: true, sparse: true },
    isVerified: { type: Boolean, default: false },

    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    notifications: [{
      type: { type: String, enum: ['follow', 'like', 'comment', 'share', 'suggestion', 'feedback', 'system'] },
      sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      message: String,
      targetType: { type: String, enum: ['post', 'profile', 'job'] },
      targetId: { type: mongoose.Schema.Types.ObjectId },
      commentId: { type: mongoose.Schema.Types.ObjectId },
      replyId: { type: mongoose.Schema.Types.ObjectId },
      isRead: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now },
    }],

    settings: {
      notifications: {
        suggestions: { type: Boolean, default: true },
        likes: { type: Boolean, default: true },
        comments: { type: Boolean, default: true },
        shares: { type: Boolean, default: true },
        newFollowers: { type: Boolean, default: true },
      },
    },

    coins: { type: Number, default: 0 },
    plan: {
      type: String,
      enum: ['free', 'plus', 'premium'],
      default: 'free',
    },
    planExpiresAt: { type: Date, default: null },
    planStartedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);