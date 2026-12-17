const express = require('express');
const router = express.Router();
const { chat } = require('../controllers/nexonAiController');
const { optionalAuth, requireAuth } = require('../middleware/optionalAuth');
const AiMemory = require('../models/AiMemory');
const AiConversation = require('../models/AiConversation');

router.post('/chat', optionalAuth, chat);

router.get('/conversations', requireAuth, async (req, res) => {
  const list = await AiConversation.find({ user: req.userId })
    .select('title lastMessageAt language')
    .sort({ lastMessageAt: -1 })
    .limit(50)
    .lean();
  res.json(list);
});

router.get('/conversations/:id', requireAuth, async (req, res) => {
  const convo = await AiConversation.findOne({ _id: req.params.id, user: req.userId }).lean();
  if (!convo) return res.status(404).json({ error: 'Not found' });
  res.json(convo);
});

router.delete('/conversations/:id', requireAuth, async (req, res) => {
  await AiConversation.deleteOne({ _id: req.params.id, user: req.userId });
  res.json({ success: true });
});

router.get('/memories', requireAuth, async (req, res) => {
  const list = await AiMemory.find({ user: req.userId, active: true })
    .sort({ updatedAt: -1 })
    .lean();
  res.json(list);
});

router.post('/memories', requireAuth, async (req, res) => {
  const { kind, key, value } = req.body || {};
  if (!kind || !value) return res.status(400).json({ error: 'kind and value required' });
  const mem = await AiMemory.create({ user: req.userId, kind, key, value, source: 'user' });
  res.json(mem);
});

router.delete('/memories/:id', requireAuth, async (req, res) => {
  await AiMemory.deleteOne({ _id: req.params.id, user: req.userId });
  res.json({ success: true });
});

router.delete('/memories', requireAuth, async (req, res) => {
  await AiMemory.deleteMany({ user: req.userId });
  res.json({ success: true });
});

module.exports = router;
