import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Send, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/useSocket';
import { profileUrl } from '../lib/profileUrl';

export default function ChatDetail() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const { user: currentUser } = useAuth();
  const { socket } = useSocket();

  const [other, setOther] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const listRef = useRef(null);

  const currentUserId =
    currentUser?._id || currentUser?.id || currentUser?.userId || null;

  useEffect(() => {
    let cancelled = false;
    api.getMessages(userId, token)
      .then((res) => {
        if (cancelled) return;
        setOther(res.other);
        setMessages(res.messages || []);
        setConversationId(res.conversationId);
      })
      .catch((error) => {
        if (!cancelled) console.error(error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, userId]);

  useEffect(() => {
    if (!socket || !conversationId) return undefined;
    socket.emit('join:conversation', conversationId);
    return () => socket.emit('leave:conversation', conversationId);
  }, [socket, conversationId]);

  useEffect(() => {
    if (!socket) return undefined;

    const onNewMessage = ({ conversationId: receivedConversationId, message } = {}) => {
      if (
        String(receivedConversationId) !== String(conversationId) ||
        !message?._id
      ) {
        return;
      }

      let senderId = message.sender?._id || message.sender;
      if (!senderId) {
        const looksMine =
          currentUserId && message.senderId
            ? String(message.senderId) === String(currentUserId)
            : false;
        senderId = looksMine ? currentUserId : other?._id;
      }

      const normalized = {
        ...message,
        sender: message.sender ?? senderId,
      };

      setMessages((currentMessages) =>
        currentMessages.some(
          (existing) => String(existing._id) === String(normalized._id)
        )
          ? currentMessages
          : [...currentMessages, normalized]
      );
    };

    socket.on('message:new', onNewMessage);
    return () => socket.off('message:new', onNewMessage);
  }, [socket, conversationId, currentUserId, other]);

  // Scroll only the message list to the bottom when messages change
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = async (e) => {
    e?.preventDefault?.();
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    try {
      const msg = await api.sendMessage(userId, t, token);
      const normalized = {
        ...msg,
        sender: msg.sender ?? currentUser ?? currentUserId,
      };
      setMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(normalized._id))) {
          return prev;
        }
        return [...prev, normalized];
      });
      setText('');
    } catch (e) {
      alert(e.message || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  const isMineMessage = (m) => {
    const senderId = m.sender?._id || m.sender;
    if (!currentUserId || !senderId) return false;
    return String(senderId) === String(currentUserId);
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-[#F4F7FE] overflow-hidden font-sans">
      {/* Header — fixed, never scrolls; respects status bar safe area */}
      <div
        className="shrink-0 bg-white px-4 py-3 flex items-center gap-3 border-b border-gray-100"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}
      >
        <button
          onClick={() => navigate(-1)}
          className="p-2 bg-gray-50 rounded-full hover:bg-gray-100"
        >
          <ArrowLeft size={20} className="text-gray-700" />
        </button>
        {other && (
          <button
            type="button"
            onClick={() => navigate(profileUrl(other))}
            className="flex items-center gap-3 min-w-0 text-left"
          >
            <img
              src={
                other.profileImageUrl ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(other.name)}`
              }
              alt={other.name}
              className="w-9 h-9 rounded-full border border-gray-200"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900 truncate flex items-center gap-1">
                {other.name}
                {other.email === 'system@nexora.app' && (
                  <ShieldCheck size={12} className="text-[#00A3FF] fill-[#00A3FF]/20" />
                )}
              </p>
              <p className="text-[10px] text-gray-500 truncate">
                {other.occupation || 'Member'}
              </p>
            </div>
          </button>
        )}
      </div>

      {/* Messages — the only scrollable region */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto p-4 space-y-2 overscroll-contain"
      >
        {loading ? (
          <div className="text-center py-10 text-sm text-gray-400">Loading…</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10 text-sm text-gray-400">
            Say hi to start the conversation 👋
          </div>
        ) : (
          messages.map((m) => {
            const isMine = isMineMessage(m);
            return (
              <div
                key={m._id}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words ${
                    isMine
                      ? 'bg-[#00A3FF] text-white rounded-br-sm'
                      : 'bg-white text-gray-800 border border-gray-100 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                  <div
                    className={`text-[9px] mt-1 ${
                      isMine ? 'text-blue-100' : 'text-gray-400'
                    }`}
                  >
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer — fixed at bottom, never scrolls */}
      <form
        onSubmit={send}
        className="shrink-0 bg-white border-t border-gray-100 p-3 flex items-center gap-2"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 12px)' }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#00A3FF]"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="bg-[#00A3FF] text-white rounded-full w-10 h-10 flex items-center justify-center disabled:opacity-50"
        >
          {sending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
        </button>
      </form>
    </div>
  );
}