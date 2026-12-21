import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Heart, MessageCircle, Share2, Bell } from 'lucide-react';
import { api } from '../../lib/api';
import { getNotificationDestination } from '../../lib/notificationDestination';
import { profileUrl } from '../../lib/profileUrl';

const iconFor = (type) => {
  switch (type) {
    case 'follow': return <UserPlus size={16} className="text-[#00A3FF]" />;
    case 'like': return <Heart size={16} className="text-red-500" />;
    case 'comment': return <MessageCircle size={16} className="text-green-500" />;
    case 'share': return <Share2 size={16} className="text-purple-500" />;
    default: return <Bell size={16} className="text-gray-500" />;
  }
};

function NotifRow({ notification, onOpen, navigate }) {
  const destination = getNotificationDestination(notification);
  const className = `w-full bg-white p-4 rounded-xl shadow-sm border flex items-start gap-3 text-left ${
    notification.isRead ? 'border-gray-100' : 'border-[#00A3FF]/30 bg-blue-50/30'
  } ${destination ? 'cursor-pointer hover:border-[#00A3FF]/50 hover:shadow-md' : 'cursor-default'}`;

  return (
    <button
      type="button"
      onClick={destination ? onOpen : undefined}
      disabled={!destination}
      className={`${className} disabled:opacity-100`}
    >
      <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center shrink-0 border border-gray-100">
        {iconFor(notification.type)}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-800 break-words">
          <strong
            role="link"
            onClick={(event) => {
              event.stopPropagation();
              if (notification.sender) navigate(profileUrl(notification.sender));
            }}
            className="font-bold hover:underline"
          >
            {notification.sender?.name || 'Someone'}
          </strong>{' '}
          {(notification.message || '').replace(notification.sender?.name || '', '').trim()}
        </p>
        <span className="text-[10px] text-gray-400 mt-1 block">
          {new Date(notification.createdAt).toLocaleString()}
        </span>
      </div>
    </button>
  );
}

export default function NotificationsPanel() {
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const [data, setData] = useState({ newNotifications: [], oldNotifications: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const response = await api.getNotifications(token);
        setData({
          newNotifications: response.newNotifications || response.all || [],
          oldNotifications: response.oldNotifications || [],
        });
        await api.markNotificationsRead(token);
      } catch (error) {
        console.error('Failed to load notifications:', error);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  if (loading) {
    return <p className="text-center py-10 text-sm text-gray-400">Loading…</p>;
  }

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#00A3FF] mb-2">
          New
        </h2>
        {data.newNotifications.length === 0 ? (
          <p className="text-xs text-gray-400">No new notifications.</p>
        ) : (
          <div className="space-y-2">
            {data.newNotifications.map((notification, index) => (
              <NotifRow
                key={notification._id || index}
                notification={notification}
                onOpen={() => navigate(getNotificationDestination(notification))}
                navigate={navigate}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
          Older
        </h2>
        {data.oldNotifications.length === 0 ? (
          <p className="text-xs text-gray-400">Nothing older.</p>
        ) : (
          <div className="space-y-2">
            {data.oldNotifications.map((notification, index) => (
              <NotifRow
                key={notification._id || index}
                notification={notification}
                onOpen={() => navigate(getNotificationDestination(notification))}
                navigate={navigate}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
