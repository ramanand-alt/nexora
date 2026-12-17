const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  eventType: {
    type: String,
    enum: ['Hackathon', 'Exhibition', 'Seminar', 'Workshop', 'Conference', 'Competition', 'Webinar', 'Meetup', 'Festival', 'Other'],
    required: true,
  },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true },
  bannerUrl: String,
  category: String,
  tags: [{ type: String }],
  registrationStart: Date,
  registrationDeadline: Date,
  eventStart: { type: Date, required: true },
  eventEnd: { type: Date, required: true },
  timeZone: { type: String, default: 'Asia/Kathmandu' },
  mode: { type: String, enum: ['Online', 'Offline', 'Hybrid'], required: true },
  venueName: String,
  fullAddress: String,
  googleMapsLocation: String,
  meetingPlatform: String,
  meetingLink: String,
  registrationMode: { type: String, enum: ['Open', 'Approval'], default: 'Open' },
  participationType: { type: String, enum: ['Individual', 'Team'], default: 'Individual' },
  maxParticipants: Number,
  minAge: Number,
  eligibilityCriteria: String,
  registrationFormFields: [{
    label: String,
    type: String,
    required: Boolean,
    options: [{ type: String }],
  }],
  requiredDocuments: [{ label: String, required: Boolean }],
  isFree: { type: Boolean, default: true },
  ticketTypes: [{
    name: String,
    price: Number,
    quantity: Number,
    paymentDeadline: Date,
  }],
  typeSpecific: { type: mongoose.Schema.Types.Mixed, default: {} },
  contactPerson: String,
  contactEmail: String,
  phoneNumber: String,
  termsAndConditions: String,
  cancellationPolicy: String,
  faqs: [{ question: String, answer: String }],
  socialLinks: {
    facebook: String,
    instagram: String,
    twitter: String,
    linkedin: String,
    website: String,
  },
  status: {
    type: String,
    enum: ['Draft', 'PendingReview', 'Published', 'Ongoing', 'Completed', 'Cancelled'],
    default: 'Draft',
  },
  publishedAt: Date,
  judges: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['Invited', 'Accepted', 'Declined'], default: 'Invited' },
    invitedAt: { type: Date, default: Date.now },
    respondedAt: Date,
  }],
  resultsPublished: { type: Boolean, default: false },
  resultsPublishedAt: Date,
}, { timestamps: true });

eventSchema.index({ business: 1, status: 1 });
eventSchema.index({ status: 1, eventStart: -1 });

module.exports = mongoose.models.Event || mongoose.model('Event', eventSchema);
