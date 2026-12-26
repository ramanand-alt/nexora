const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema({
  portfolio: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Portfolio',
    required: true,
    index: true,
  },
  toUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, maxlength: 200 },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  read: { type: Boolean, default: false },
  ip: String,
}, { timestamps: true });

module.exports =
  mongoose.models.ContactMessage ||
  mongoose.model('ContactMessage', contactMessageSchema);
