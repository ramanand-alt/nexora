// server/routes/auth.js
const express = require('express');
const router = express.Router();
const {
  signup, login, googleLogin, me, requestOTP, verifyOTP, searchUsers, updateProfile,
  changePassword, checkUsername, usernameSuggestions, updateAccount, requestDeletionOTP,
} = require('../controllers/authController');
const accountController = require('../controllers/accountController');
const { requireAuth, requireReactivationAuth } = require('../middleware/auth');
const mpinController = require('../controllers/mpinController');

router.post('/request-otp', requestOTP);
router.post('/verify-otp', verifyOTP);
router.post('/signup', signup);
router.post('/login', login);
router.post('/google', googleLogin);
router.get('/search', requireAuth, searchUsers); // FIX: was public
router.get('/username/check', requireAuth, checkUsername);
router.get('/username/suggestions', requireAuth, usernameSuggestions);
router.get('/me', requireAuth, me);
router.put('/update-profile', requireAuth, updateProfile);
router.put('/account', requireAuth, updateAccount);
router.put('/change-password', requireAuth, changePassword);
router.post('/account/deactivate', requireAuth, accountController.deactivateAccount);
router.post('/account/deletion-otp', requireAuth, requestDeletionOTP);
router.post('/account/reactivate', requireReactivationAuth, accountController.reactivateAccount);
router.post('/account/delete', requireAuth, accountController.requestDeletion);
router.get('/mpin/status', requireAuth, mpinController.mpinStatus);
router.post('/mpin/setup', requireAuth, mpinController.setupMpin);
router.post('/mpin/change', requireAuth, mpinController.changeMpin);

// REMOVED: router.get('/user/:id', getUserProfile);  ← was unauthenticated & leaked data
module.exports = router;