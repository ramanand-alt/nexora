const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['Job', 'Internship'], required: true },
  category: String,
  workType: { type: String, enum: ['Remote', 'On-site', 'Hybrid'], required: true },
  location: { type: String, required: true },
  description: { type: String, required: true },
  postImageUrl: String,
  applicationDeadline: Date,
  salary: String,
  experience: String,
  eligibility: String,
  stipend: String,
  duration: String,
  requirements: [{ type: String }],
  responsibilities: [{ type: String }],
  recruitmentProcess: String,
  status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
  promoted: { type: Boolean, default: false },
  promotedUntil: { type: Date, default: null },
}, { strict: false, timestamps: true });

module.exports = mongoose.models.Job || mongoose.model('Job', jobSchema);
