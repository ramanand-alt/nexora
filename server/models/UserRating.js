const mongoose = require('mongoose');

const userRatingSchema = new mongoose.Schema(
  {
    rater: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rated: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
    review: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

userRatingSchema.index({ rater: 1, rated: 1 }, { unique: true });
userRatingSchema.index({ rated: 1, createdAt: -1 });

module.exports =
  mongoose.models.UserRating || mongoose.model('UserRating', userRatingSchema);
