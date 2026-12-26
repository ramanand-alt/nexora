const express = require('express');
const router = express.Router();
const controller = require('../controllers/analyticsController');
const premiumOnly = require('../middleware/premiumOnly');
const { requireAuth } = require('../middleware/auth');

router.get('/dashboard', requireAuth, premiumOnly, controller.getDashboard);

module.exports = router;
