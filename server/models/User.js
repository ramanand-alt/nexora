const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    googleId: { type: String, sparse: true, index: true },
    needsProfileCompletion: { type: Boolean, default: false },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''] },
    dob: { type: Date },
    address: { type: String, trim: true },
    education: { type: String, trim: true },
    occupation: { type: String, trim: true },
    skills: [{ type: String }],
    company: { type: String, trim: true },
    website: { type: String, trim: true },
    referralCode: { type: String, trim: true, unique: true, sparse: true },
    isVerified: { type: Boolean, default: false },
    isAdmin: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    isDeactivated: { type: Boolean, default: false },
    deactivatedAt: { type: Date },
    coins: { type: Number, default: 0 },

    // --- NEW FIELDS ---
    mobile: { 
  type: String, 
  required: true, 
  unique: true, 
  trim: true 
},
    profileImageUrl: { type: String },
    linkedinUrl: { type: String },
    githubUrl: { type: String },
    bio: { type: String },

    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    notifications: [{
  type: {
    type: String,
    enum: ['follow', 'like', 'comment', 'share', 'suggestion', 'system', 'feedback', 'event_judge_invite', 'event_judge_accepted', 'event_judge_declined', 'event_result'],
  },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  message: String,
  targetType: { type: String, enum: ['post', 'profile', 'job', 'event'] },
  targetId: { type: mongoose.Schema.Types.ObjectId },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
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
        events: { type: Boolean, default: true },
      },
      privacy: {
        whoCanMessage: {
          type: String,
          enum: ['everyone', 'followers', 'nobody'],
          default: 'everyone',
        },
      },
      display: {
        theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
      },
    }
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);