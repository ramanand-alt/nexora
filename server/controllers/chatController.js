const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { emitNewMessage } = require('../socket');
const { getBlockSets, isBlockedBetween } = require('../utils/blocks');

// Helper — get or create the conversation between the current user and target
async function getOrCreateConversation(currentUserId, otherUserId) {
  if (String(currentUserId) === String(otherUserId)) {
    throw new Error('Cannot create a conversation with yourself');
  }
  let convo = await Conversation.findOne({
    participants: { $all: [currentUserId, otherUserId], $size: 2 },
  });
  if (convo) return convo;

  convo = await Conversation.create({
    participants: [currentUserId, otherUserId],
    state: [
      { user: currentUserId, unreadCount: 0 },
      { user: otherUserId, unreadCount: 0 },
    ],
  });
  return convo;
}

async function getMessagingAccess(senderId, recipientId) {
  const [sender, recipient] = await Promise.all([
    User.findById(senderId).select('blockedUsers'),
    User.findById(recipientId).select(
      'name profileImageUrl occupation email blockedUsers following isBlocked isDeactivated settings.privacy.whoCanMessage'
    ),
  ]);
  if (!sender) return { status: 401, error: 'Your account was not found' };
  if (!recipient || recipient.isDeactivated || recipient.isBlocked) {
    return { status: 404, error: 'User not found' };
  }

  const senderBlockedRecipient = (sender.blockedUsers || []).some(
    (id) => String(id) === String(recipientId)
  );
  const recipientBlockedSender = (recipient.blockedUsers || []).some(
    (id) => String(id) === String(senderId)
  );
  if (senderBlockedRecipient || recipientBlockedSender) {
    return { status: 403, error: 'Messaging is unavailable for this conversation' };
  }

  const policy = recipient.settings?.privacy?.whoCanMessage || 'everyone';
  if (policy === 'nobody') {
    return { status: 403, error: 'This user is not accepting messages' };
  }
  if (
    policy === 'followers' &&
    !(recipient.following || []).some((id) => String(id) === String(senderId))
  ) {
    return { status: 403, error: 'This user only accepts messages from people they follow' };
  }

  return { recipient };
}

// GET /api/chat/conversations?tab=all|unread|starred
exports.getConversations = async (req, res) => {
  try {
    const currentUserId = req.userId;
    const { tab = 'all' } = req.query;

    const convos = await Conversation.find({ participants: currentUserId })
      .populate('participants', 'name profileImageUrl occupation email')
      .populate('lastMessage')
      .sort({ lastMessageAt: -1 })
      .lean();

    const shaped = convos.map((c) => {
      const state = (c.state || []).find(
        (s) => String(s.user) === String(currentUserId)
      ) || { unreadCount: 0, starred: false };
      const other = c.participants.find(
        (p) => String(p._id) !== String(currentUserId)
      );
      return {
        _id: c._id,
        other,
        lastMessage: c.lastMessage
          ? {
              text: c.lastMessage.text,
              mediaType: c.lastMessage.mediaType,
              sender: c.lastMessage.sender,
              createdAt: c.lastMessage.createdAt,
            }
          : null,
        unreadCount: state.unreadCount || 0,
        starred: state.starred || false,
        lastMessageAt: c.lastMessageAt,
      };
    });

    const blockSets = await getBlockSets(currentUserId);
    let filtered = shaped.filter(
      (conversation) =>
        conversation.other &&
        !isBlockedBetween(
          blockSets.blockedByMe,
          blockSets.blockedMe,
          conversation.other._id
        )
    );
    if (tab === 'unread') filtered = filtered.filter((c) => c.unreadCount > 0);
    if (tab === 'starred') filtered = filtered.filter((c) => c.starred);

    res.status(200).json(filtered);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/chat/:userId/messages  — full message history + conversation id
exports.getMessages = async (req, res) => {
  try {
    const currentUserId = req.userId;
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    if (String(userId) === String(currentUserId)) {
      return res.status(400).json({ error: 'Cannot chat with yourself' });
    }

    const access = await getMessagingAccess(currentUserId, userId);
    if (access.error) return res.status(access.status).json({ error: access.error });
    const otherUser = {
      _id: access.recipient._id,
      name: access.recipient.name,
      profileImageUrl: access.recipient.profileImageUrl,
      occupation: access.recipient.occupation,
      email: access.recipient.email,
    };

    const convo = await getOrCreateConversation(currentUserId, userId);

    const messages = await Message.find({
      conversation: convo._id,
      deletedAt: null,
    })
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    // mark as read
    await Conversation.updateOne(
      { _id: convo._id, 'state.user': currentUserId },
      {
        $set: {
          'state.$.unreadCount': 0,
          'state.$.lastReadAt': new Date(),
        },
      }
    );

    res.status(200).json({
      conversationId: convo._id,
      other: otherUser,
      messages,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/chat/:userId/messages  — send a message
exports.sendMessage = async (req, res) => {
  try {
    const currentUserId = req.userId;
    const { userId } = req.params;
    const { text } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    if (String(userId) === String(currentUserId)) {
      return res.status(400).json({ error: 'Cannot chat with yourself' });
    }
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Message text required' });
    }

    const access = await getMessagingAccess(currentUserId, userId);
    if (access.error) return res.status(access.status).json({ error: access.error });

    const convo = await getOrCreateConversation(currentUserId, userId);
    const msg = await Message.create({
      conversation: convo._id,
      sender: currentUserId,
      text: text.trim(),
    });

    // Update conversation
    convo.lastMessage = msg._id;
    convo.lastMessageAt = new Date();

    // Increment unread for other user
    await Conversation.updateOne(
      { _id: convo._id, 'state.user': userId },
      { $inc: { 'state.$.unreadCount': 1 } }
    );
    await convo.save();

    const io = req.app.get('io');
    if (io) {
      emitNewMessage(io, {
        conversationId: convo._id,
        message: msg.toObject(),
        recipientIds: [String(currentUserId), String(userId)],
      });
    }

    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/chat/:conversationId/star  — toggle starred
exports.toggleStar = async (req, res) => {
  try {
    const currentUserId = req.userId;
    const { conversationId } = req.params;

    const convo = await Conversation.findById(conversationId);
    if (!convo) return res.status(404).json({ error: 'Conversation not found' });

    const state = convo.state.find(
      (s) => String(s.user) === String(currentUserId)
    );
    if (!state) {
      convo.state.push({
        user: currentUserId,
        starred: true,
        unreadCount: 0,
      });
    } else {
      state.starred = !state.starred;
    }
    await convo.save();

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/chat/search-companions?q=
exports.searchCompanions = async (req, res) => {
  try {
    const currentUserId = req.userId;
    const q = String(req.query.q || '').trim();

    const me = await User.findById(currentUserId).select('followers following');
    if (!me) return res.status(404).json({ error: 'User not found' });
    const blockSets = await getBlockSets(currentUserId);

    // Companions = mutual follow
    const followingSet = new Set((me.following || []).map(String));
    const companionIds = (me.followers || [])
      .map(String)
      .filter(
        (id) =>
          followingSet.has(id) &&
          !isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, id)
      );

    const filter = {
      _id: { $in: companionIds },
      blockedUsers: { $ne: currentUserId },
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
    };
    if (q) filter.name = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };

    const users = await User.find(filter)
      .select('name profileImageUrl occupation')
      .limit(20);

    res.status(200).json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};