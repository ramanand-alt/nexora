const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({}, { strict: false, timestamps: true });

module.exports = mongoose.models.Application || mongoose.model('Application', applicationSchema);
