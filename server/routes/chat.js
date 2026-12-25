const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/chatController');
const { requireAuth } = require('../middleware/auth');

router.get('/conversations', requireAuth, ctrl.getConversations);
router.get('/search-companions', requireAuth, ctrl.searchCompanions);
router.get('/:userId/messages', requireAuth, ctrl.getMessages);
router.post('/:userId/messages', requireAuth, ctrl.sendMessage);
router.put('/:conversationId/star', requireAuth, ctrl.toggleStar);

module.exports = router;