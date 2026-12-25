const express = require('express');
const router = express.Router();
const multer = require('multer');
const { createFeedback, getMyFeedback } = require('../controllers/feedbackController');
const { requireAuth } = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.post('/', requireAuth, upload.single('attachment'), createFeedback);
router.get('/my', requireAuth, getMyFeedback);

module.exports = router;