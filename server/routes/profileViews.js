const express = require('express');
const router = express.Router();
const controller = require('../controllers/profileViewController');
const premiumOnly = require('../middleware/premiumOnly');
const { requireAuth } = require('../middleware/auth');

router.post('/:id/view', requireAuth, controller.recordView);
router.get('/me/visitors', requireAuth, premiumOnly, controller.getProfileVisitors);

module.exports = router;
