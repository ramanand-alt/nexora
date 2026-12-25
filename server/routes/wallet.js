const express = require('express');
const ctrl = require('../controllers/walletController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/khalti/initiate', requireAuth, ctrl.initiateKhalti);
router.post('/khalti/verify', requireAuth, ctrl.verifyKhalti);
router.post('/send', requireAuth, ctrl.sendCoins);
router.get('/transactions', requireAuth, ctrl.getTransactions);
router.get('/search-users', requireAuth, ctrl.searchUsers);
router.get('/linked', requireAuth, ctrl.listLinkedWallets);
router.post('/linked', requireAuth, ctrl.addLinkedWallet);
router.patch('/linked/:id', requireAuth, ctrl.updateLinkedWallet);
router.delete('/linked/:id', requireAuth, ctrl.removeLinkedWallet);

module.exports = router;
