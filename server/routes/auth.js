// server/routes/auth.js
const express = require('express');
const router = express.Router();
const {
  signup, login, googleLogin, me, requestOTP, verifyOTP, searchUsers, updateProfile,
  changePassword, deactivateAccount, deleteAccount,
} = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

router.post('/request-otp', requestOTP);
router.post('/verify-otp', verifyOTP);
router.post('/signup', signup);
router.post('/login', login);
router.post('/google', googleLogin);
router.get('/search', requireAuth, searchUsers); // FIX: was public
router.get('/me', requireAuth, me);
router.put('/update-profile', requireAuth, updateProfile);
router.put('/change-password', requireAuth, changePassword);
router.post('/deactivate', requireAuth, deactivateAccount);
router.delete('/account', requireAuth, deleteAccount);

// REMOVED: router.get('/user/:id', getUserProfile);  ← was unauthenticated & leaked data
module.exports = router;