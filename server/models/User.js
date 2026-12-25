const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, trim: true, lowercase: true, unique: true, sparse: true, maxlength: 30 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    mpinHash: { type: String, select: false },
    mpinSetAt: { type: Date },
    googleId: { type: String, sparse: true, index: true },
    needsProfileCompletion: { type: Boolean, default: false },
    mandatorySinceStart: { type: Boolean, default: false },
    profileMissingFields: [{ type: String }],
    nameChangedAt: { type: Date },
    usernameChangedAt: { type: Date },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''] },
    dob: { type: Date },
    country: { type: String, trim: true },
    province: { type: String, trim: true },
    district: { type: String, trim: true },
    municipality: { type: String, trim: true },
    tole: { type: String, trim: true },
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
    deletionRequestedAt: { type: Date, default: null },
    deletionScheduledFor: { type: Date, default: null },
    deletionReason: { type: String, trim: true, maxlength: 500, default: null },
    deletionVerificationMethod: {
      type: String,
      enum: ['password', 'otp', null],
      default: null,
    },
    coins: { type: Number, default: 0 },
    plan: {
      type: String,
      enum: ['free', 'plus', 'premium'],
      default: 'free',
    },
    planExpiresAt: { type: Date, default: null },
    planStartedAt: { type: Date, default: null },

    // --- NEW FIELDS ---
    mobile: { 
  type: String, 
  required: true, 
  unique: true, 
  trim: true 
},
    profileImageUrl: { type: String },
    bannerUrl: { type: String },
    linkedinUrl: { type: String },
    githubUrl: { type: String },
    bio: { type: String, maxlength: 200, trim: true },
    hometown: { type: String, trim: true, maxlength: 100 },
    educations: [{
      level: {
        type: String,
        enum: ['School', 'High School', 'Undergraduate', 'Graduate', 'Post Graduate', 'Doctoral', 'Other'],
      },
      institution: { type: String, trim: true },
      field: { type: String, trim: true },
      startYear: { type: String, trim: true },
      endYear: { type: String, trim: true },
      currentlyStudying: { type: Boolean, default: false },
    }],
    experiences: [{
      title: { type: String, trim: true },
      company: { type: String, trim: true },
      location: { type: String, trim: true },
      startDate: { type: String, trim: true },
      endDate: { type: String, trim: true },
      current: { type: Boolean, default: false },
      description: { type: String, trim: true, maxlength: 500 },
    }],
    hobbies: [{ type: String, trim: true, maxlength: 60 }],
    socialLinks: [{
      platform: { type: String, trim: true, maxlength: 40 },
      url: { type: String, trim: true, maxlength: 300 },
    }],
    ratingSummary: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },

    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    notifications: [{
  type: {
    type: String,
    enum: ['follow', 'like', 'comment', 'share', 'suggestion', 'system', 'feedback', 'rating', 'event_judge_invite', 'event_judge_accepted', 'event_judge_declined', 'event_result'],
  },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  message: String,
  targetType: { type: String, enum: ['post', 'profile', 'job', 'event', 'wallet'] },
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

userSchema.index({ username: 1 }, { unique: true, sparse: true });
userSchema.index(
  { deletionScheduledFor: 1 },
  { partialFilterExpression: { deletionScheduledFor: { $type: 'date' } } }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);