const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/planController');
const { requireAuth } = require('../middleware/auth');

router.get('/', ctrl.getPlans);
router.get('/my', requireAuth, ctrl.getMyPlan);
router.post('/subscribe', requireAuth, ctrl.subscribe);
router.post('/initiate-qr', requireAuth, ctrl.initiateQrPayment);
router.post('/qr-receipt', requireAuth, ctrl.submitQrReceipt);
router.get('/payment-status/:id', requireAuth, ctrl.getPaymentStatus);

module.exports = router;
