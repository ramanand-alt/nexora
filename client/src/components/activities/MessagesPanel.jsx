import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/useSocket';
import StoryStrip from '../messages/StoryStrip';
import StoryViewer from '../messages/StoryViewer';
import CompanionSearch from '../messages/CompanionSearch';
import ChatList from '../messages/ChatList';

const TABS = [
  { id: 'all', label: 'Chats' },
  { id: 'unread', label: 'Unread' },
  { id: 'starred', label: 'Starred' },
];

function playNotificationSound() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.16);
  oscillator.connect(gain);
  gain.connect(context.destination);
  context.resume().catch((error) => {
    console.error('Failed to resume audio context:', error);
  });
  oscillator.start();
  oscillator.stop(context.currentTime + 0.17);
  oscillator.onended = () => context.close();
}

export default function MessagesPanel() {
  const token = localStorage.getItem('nexora_token');
  const { user } = useAuth();
  const { socket } = useSocket();

  const [tab, setTab] = useState('all');
  const [conversations, setConversations] = useState([]);
  const [stories, setStories] = useState([]);
  const [storyAuthorId, setStoryAuthorId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    try {
      const list = await api.getConversations(tab, token);
      setConversations(list || []);
    } catch (error) {
      console.error(error);
    }
  }, [tab, token]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([
        loadConversations(),
        api.getStories(token).then((list) => setStories(list || [])).catch(() => {}),
      ]);
      setLoading(false);
    })();
  }, [loadConversations, token]);

  useEffect(() => {
    if (!socket) return undefined;

    const onNewMessage = ({ message } = {}) => {
      loadConversations();
      const senderId = message?.sender?._id || message?.sender;
      if (String(senderId) !== String(user?._id)) {
        try {
          playNotificationSound();
        } catch (error) {
          console.error('Failed to play message notification sound:', error);
        }
      }
    };

    socket.on('message:new', onNewMessage);
    return () => socket.off('message:new', onNewMessage);
  }, [loadConversations, socket, user?._id]);

  return (
    <div>
      <CompanionSearch token={token} />

      {stories.length > 0 && (
        <div className="pt-4">
          <StoryStrip
            stories={stories}
            onOpen={(story) => setStoryAuthorId(story.authorId)}
          />
        </div>
      )}

      <div className="pt-3">
        <div className="flex bg-white rounded-xl border border-gray-100 p-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                tab === item.id
                  ? 'bg-[#00A3FF] text-white shadow'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-3">
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {loading ? (
            <p className="text-center py-10 text-sm text-gray-400">Loading…</p>
          ) : (
            <ChatList
              conversations={conversations}
              token={token}
              onRefetch={loadConversations}
            />
          )}
        </div>
      </div>

      {storyAuthorId && (
        <StoryViewer
          key={storyAuthorId}
          userId={storyAuthorId}
          token={token}
          allStories={stories}
          onSwitchAuthor={(nextUserId) => setStoryAuthorId(nextUserId)}
          onClose={() => {
            setStoryAuthorId(null);
            api.getStories(token).then((list) => setStories(list || [])).catch(console.error);
          }}
        />
      )}
    </div>
  );
}
