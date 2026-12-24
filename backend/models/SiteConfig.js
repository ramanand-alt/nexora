const mongoose = require('mongoose');

const siteConfigSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  qrCodeUrl: { type: String, default: '' },
  qrAccountName: { type: String, default: '' },
  qrAccountNumber: { type: String, default: '' },
  qrBankName: { type: String, default: '' },
  instructions: { type: String, default: '' },
  supportEmail: { type: String, default: '' },
  supportPhone: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.models.SiteConfig || mongoose.model('SiteConfig', siteConfigSchema);
