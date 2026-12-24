const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({}, { strict: false, timestamps: true });

module.exports = mongoose.models.Promotion || mongoose.model('Promotion', promotionSchema);
