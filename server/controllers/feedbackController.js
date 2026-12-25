// server/controllers/feedbackController.js
const Feedback = require('../models/Feedback');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function uploadBuffer(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'auto', folder },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

// POST /api/feedback  — user submits
exports.createFeedback = async (req, res) => {
  try {
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const type = String(req.body?.type || 'general').trim();
    const allowedTypes = ['bug', 'feature', 'review', 'general'];
    const ratingValue = req.body?.rating;
    const rating = ratingValue === undefined || ratingValue === ''
      ? null
      : Number(ratingValue);

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid feedback type' });
    }
    if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    if (type === 'review' && rating === null) {
      return res.status(400).json({ error: 'Please provide a rating for your review' });
    }

    if (title.length < 5) {
      return res.status(400).json({ error: 'Title must be at least 5 characters' });
    }
    if (description.length < 10) {
      return res.status(400).json({ error: 'Description must be at least 10 characters' });
    }
    if (title.length > 120) {
      return res.status(400).json({ error: 'Title too long (max 120)' });
    }
    if (description.length > 2000) {
      return res.status(400).json({ error: 'Description too long (max 2000)' });
    }

    let attachmentUrl = null;
    if (req.file) {
      try {
        const result = await uploadBuffer(req.file.buffer, 'nexora_feedback');
        attachmentUrl = result.secure_url;
      } catch (e) {
        console.error('Cloudinary upload failed:', e.message);
        return res.status(500).json({ error: 'Attachment upload failed' });
      }
    }

    const feedback = await Feedback.create({
      user: req.userId,
      type,
      title,
      description,
      rating,
      attachmentUrl,
    });

    return res.status(201).json({ success: true, feedback });
  } catch (err) {
    console.error('createFeedback error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// GET /api/feedback/my
exports.getMyFeedback = async (req, res) => {
  try {
    const items = await Feedback.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json(items);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};