const { generateAnswer } = require('../services/aiService');
const { searchWeb } = require('../services/searchService');
const { buildPlatformContext } = require('../utils/nexonPlatformContext');
const User = require('../models/User');
const Business = require('../models/Business');
const AiConversation = require('../models/AiConversation');
const { getRelevantMemory } = require('../utils/aiMemory');

const SUPPORTED_LANGUAGES = ['en', 'ne'];
const MAX_USER_HISTORY_CHARS = 4000;
const MAX_ASSISTANT_HISTORY_CHARS = 16000;
const maxFor = (role) => role === 'user' ? MAX_USER_HISTORY_CHARS : MAX_ASSISTANT_HISTORY_CHARS;

function logError(tag, details) {
  console.error(`\n❌ [Nexon AI] ${tag}`);
  console.error(JSON.stringify(details, null, 2));
  console.error('──────────────────────────────────────────\n');
}

function logInfo(tag, details) {
  console.log(`\n✅ [Nexon AI] ${tag}`);
  console.log(JSON.stringify(details, null, 2));
  console.log('──────────────────────────────────────────\n');
}

exports.chat = async (req, res) => {
  const startTime = Date.now();
  try {
    const {
      message,
      history = [],
      webSearch = false,
      platformSearch = true,
      language = 'en',
    } = req.body || {};

    if (typeof message !== 'string' || !message.trim()) {
      logError('REJECTED: Empty or non-string message', { receivedType: typeof message, body: req.body });
      return res.status(400).json({ success: false, message: 'Please enter a question.' });
    }
    if (message.length > 4000) {
      logError('REJECTED: Message too long', { length: message.length, max: 4000 });
      return res.status(400).json({ success: false, message: 'Message is too long.' });
    }
    if (!Array.isArray(history) || history.length > 20) {
      logError('REJECTED: Invalid history length', {
        historyLength: Array.isArray(history) ? history.length : 'N/A',
        max: 20,
      });
      return res.status(400).json({ success: false, message: 'Invalid conversation context.' });
    }

    const validHistory = history.every((item) => {
      if (!item || typeof item.content !== 'string') return false;
      if (!['user', 'assistant'].includes(item.role)) return false;
      return item.content.length <= maxFor(item.role);
    });
    if (!validHistory) {
      logError('REJECTED: Invalid history item', { historyLength: history.length });
      return res.status(400).json({ success: false, message: 'Invalid conversation context.' });
    }

    const lang = SUPPORTED_LANGUAGES.includes(language) ? language : 'en';
    const userId = req.userId || null;

    let userContext = null;
    if (userId) {
      const user = await User.findById(userId).select('name occupation company skills bio');
      const hasBusiness = await Business.exists({ owner: userId });
      if (user) {
        userContext = {
          name: user.name,
          occupation: user.occupation,
          company: user.company,
          skills: user.skills,
          bio: user.bio,
          isBusinessOwner: Boolean(hasBusiness),
        };
      }
    }

    let memoryContext = '';
    if (userId) {
      try {
        memoryContext = await getRelevantMemory(userId, message);
      } catch (error) {
        console.error('memory retrieval failed:', error.message);
      }
    }

    let sources = [];
    if (webSearch === true) {
      try {
        sources = await searchWeb(message);
        logInfo('Web search complete', { resultCount: sources.length });
      } catch (searchErr) {
        logError('Web search failed (continuing without sources)', { error: searchErr.message });
      }
    }

    let platformContext = '';
    if (platformSearch && userId) {
      try {
        platformContext = await buildPlatformContext({ message, userId });
        logInfo('Platform context built', { length: platformContext.length });
      } catch (error) {
        logError('Platform context failed', { error: error.message });
      }
    }

    const answer = await generateAnswer(message.trim(), history, sources, lang, {
      userContext,
      platformContext,
      memoryContext,
    });

    const duration = Date.now() - startTime;
    logInfo('Response generated', {
      durationMs: duration,
      answerPreview: answer.slice(0, 100),
      sourceCount: sources.length,
    });
    if (userId) {
      try {
        const conversationId = req.body.conversationId;
        let convo = conversationId
          ? await AiConversation.findOne({ _id: conversationId, user: userId })
          : null;
        if (!convo) {
          convo = await AiConversation.create({
            user: userId,
            title: message.trim().slice(0, 60),
            language: lang,
            messages: [],
          });
        }
        convo.language = lang;
        convo.messages.push({ role: 'user', content: message.trim() });
        convo.messages.push({ role: 'assistant', content: answer, sources });
        convo.lastMessageAt = new Date();
        await convo.save();
        return res.json({ success: true, answer, sources, conversationId: convo._id });
      } catch (error) {
        console.error('conversation save failed:', error.message);
      }
    }
    return res.json({ success: true, answer, sources });
  } catch (error) {
    logError('UNHANDLED EXCEPTION in /api/nexon-ai/chat', {
      errorName: error.name,
      errorMessage: error.message,
      durationMs: Date.now() - startTime,
      stack: error.stack,
    });
    return res.status(500).json({
      success: false,
      message: 'Unable to generate a response. Please try again.',
    });
  }
};
