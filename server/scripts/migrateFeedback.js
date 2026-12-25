// server/scripts/migrateFeedback.js
const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Feedback.updateMany(
    { status: { $in: ['Under Review', 'In Progress'] } },
    { $set: { status: 'New' } }
  );
  await Feedback.updateMany({ status: 'Fixed' }, { $set: { status: 'Accepted' } });
  console.log('Migration done');
  await mongoose.disconnect();
})();