const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  eventType: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  bannerUrl: String,
  category: String,
  tags: [{ type: String }],
  eventStart: Date,
  eventEnd: Date,
  mode: String,
  venueName: String,
  fullAddress: String,
  status: {
    type: String,
    enum: ['Draft', 'PendingReview', 'Published', 'Ongoing', 'Completed', 'Cancelled'],
    default: 'Draft',
  },
  judges: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['Invited', 'Accepted', 'Declined'], default: 'Invited' },
  }],
  promoted: { type: Boolean, default: false },
  promotedUntil: { type: Date, default: null },
}, { strict: false, timestamps: true });

module.exports = mongoose.models.Event || mongoose.model('Event', eventSchema);
