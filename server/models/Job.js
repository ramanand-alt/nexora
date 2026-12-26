const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', default: null },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  posterType: {
    type: String,
    enum: ['business', 'user'],
    default: 'business',
  },
  title: { type: String, required: true },
  type: { type: String, enum: ['Job', 'Internship'], required: true },
  category: { type: String },
  workType: { type: String, enum: ['Remote', 'On-site', 'Hybrid'], required: true },
  location: { type: String, required: true },
  description: { type: String, required: true },
  postImageUrl: { type: String },
  applicationDeadline: { type: Date },
  
  salary: { type: String },
  experience: { type: String },
  eligibility: { type: String },
  
  stipend: { type: String },
  duration: { type: String },
  requirements: [{ type: String }],
  responsibilities: [{ type: String }],
  recruitmentProcess: { type: String },

  // --- NEW: Engagement Fields ---
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  saves: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  shares: { type: Number, default: 0 },

  status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
  promoted: { type: Boolean, default: false },
  promotedUntil: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.models.Job || mongoose.model('Job', jobSchema);