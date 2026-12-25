const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    participants: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
    lastMessageAt: { type: Date, default: Date.now },
    // Per-user state: unread count, starred, muted
    state: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        unreadCount: { type: Number, default: 0 },
        starred: { type: Boolean, default: false },
        lastReadAt: { type: Date, default: null },
      },
    ],
  },
  { timestamps: true }
);

// Unique pair index — prevents duplicate conversations between the same 2 users
conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

module.exports =
  mongoose.models.Conversation ||
  mongoose.model('Conversation', conversationSchema);