const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Conversation = require('./models/Conversation');
const User = require('./models/User');

function setupSocket(io) {
  io.use(async (socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) return next(new Error('Authentication required'));

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return next(new Error('Invalid token'));
    }

    if (payload.purpose || !payload.id || !mongoose.Types.ObjectId.isValid(payload.id)) {
      return next(new Error('Invalid token'));
    }

    let user;
    try {
      user = await User.findById(payload.id).select('_id isBlocked isDeactivated deletionScheduledFor');
    } catch (error) {
      console.error('Socket authentication lookup failed:', error);
      return next(new Error('Authentication service unavailable'));
    }
    if (!user || user.isBlocked || user.isDeactivated || user.deletionScheduledFor) {
      return next(new Error('Account is unavailable'));
    }
    socket.userId = String(user._id);
    return next();
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('join:conversation', async (conversationId) => {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) return;
      try {
        const conversation = await Conversation.exists({
          _id: conversationId,
          participants: socket.userId,
        });
        if (conversation) socket.join(`conversation:${conversationId}`);
      } catch (error) {
        console.error('Failed to join conversation room:', error);
      }
    });

    socket.on('leave:conversation', (conversationId) => {
      if (typeof conversationId === 'string') {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on('typing', async ({ conversationId, toUserId } = {}) => {
      if (
        !mongoose.Types.ObjectId.isValid(conversationId) ||
        !mongoose.Types.ObjectId.isValid(toUserId)
      ) {
        return;
      }
      try {
        const conversation = await Conversation.exists({
          _id: conversationId,
          participants: { $all: [socket.userId, toUserId], $size: 2 },
        });
        if (conversation) {
          io.to(`user:${toUserId}`).emit('typing', {
            fromUserId: socket.userId,
            conversationId,
          });
        }
      } catch (error) {
        console.error('Failed to send typing event:', error);
      }
    });
  });
}

function emitNewMessage(io, { conversationId, message, recipientIds }) {
  const rooms = new Set([
    `conversation:${conversationId}`,
    ...recipientIds.map((recipientId) => `user:${String(recipientId)}`),
  ]);
  io.to([...rooms]).emit('message:new', {
    conversationId: String(conversationId),
    message,
  });
}

module.exports = { setupSocket, emitNewMessage };
