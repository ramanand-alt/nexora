// client/src/components/notifications/NotificationsDropdown.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, UserPlus, Heart, MessageCircle, Share2, Bell } from 'lucide-react';
import { api } from '../../lib/api';
import { getNotificationDestination } from '../../lib/notificationDestination';
import { profileUrl } from '../../lib/profileUrl';

const iconFor = (type) => {
  switch (type) {
    case 'follow': return <UserPlus size={14} className="text-[#00A3FF]" />;
    case 'like': return <Heart size={14} className="text-red-500" />;
    case 'comment': return <MessageCircle size={14} className="text-green-500" />;
    case 'share': return <Share2 size={14} className="text-purple-500" />;
    default: return <Bell size={14} className="text-gray-500" />;
  }
};

function NotificationPreview({ notification, onClick, navigate, onClose }) {
  return (
    <div
      className={`w-full flex items-start gap-2 py-1.5 border-b border-gray-50 last:border-0 text-left ${
        onClick ? 'hover:bg-blue-50/60 cursor-pointer' : 'cursor-default'
      }`}
    >
      <button
        type="button"
        onClick={() => {
          if (!notification.sender?._id) return;
          onClose();
          navigate(profileUrl(notification.sender));
        }}
        className="w-7 h-7 rounded-full bg-gray-50 flex items-center justify-center shrink-0 border border-gray-100"
      >
        {iconFor(notification.type)}
      </button>
      <button type="button" onClick={onClick} disabled={!onClick} className="min-w-0 text-left disabled:opacity-100">
        <p className="text-[11px] text-gray-800 truncate">
          <b
            role="link"
            onClick={(event) => {
              event.stopPropagation();
              if (!notification.sender?._id) return;
              onClose();
              navigate(profileUrl(notification.sender));
            }}
            className="hover:underline"
          >
            {notification.sender?.name || 'Someone'}
          </b>{' '}
          {(notification.message || '').replace(notification.sender?.name || '', '').trim()}
        </p>
        <span className="text-[9px] text-gray-400">
          {new Date(notification.createdAt).toLocaleString()}
        </span>
      </button>
    </div>
  );
}

export default function NotificationsDropdown({ token, onClose }) {
  const navigate = useNavigate();
  const [data, setData] = useState({ newNotifications: [], oldNotifications: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getNotifications(token);
        setData({
          newNotifications: res.newNotifications || res.all || [],
          oldNotifications: res.oldNotifications || [],
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const preview = (list) => list.slice(0, 3);
  const openNotification = (notification) => {
    const destination = getNotificationDestination(notification);
    if (!destination) return undefined;
    return () => {
      onClose();
      navigate(destination);
    };
  };

  return (
    <div className="absolute right-0 top-full mt-2 w-[380px] bg-white border border-gray-100 rounded-2xl shadow-2xl z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-bold text-gray-900">Notifications</h3>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-gray-100 text-gray-400"
        >
          <X size={16} />
        </button>
      </div>

      <div className="max-h-[420px] overflow-y-auto p-3 space-y-4">
        {loading ? (
          <p className="text-center py-8 text-xs text-gray-400">Loading…</p>
        ) : (
          <>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00A3FF] mb-1.5">
                New
              </p>
              {data.newNotifications.length === 0 ? (
                <p className="text-[11px] text-gray-400">No new notifications</p>
              ) : (
                preview(data.newNotifications).map((n, i) => (
                  <NotificationPreview
                    key={n._id || i}
                    notification={n}
                    onClick={openNotification(n)}
                    navigate={navigate}
                    onClose={onClose}
                  />
                ))
              )}
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                Older
              </p>
              {data.oldNotifications.length === 0 ? (
                <p className="text-[11px] text-gray-400">Nothing older</p>
              ) : (
                preview(data.oldNotifications).map((n, i) => (
                  <NotificationPreview
                    key={n._id || i}
                    notification={n}
                    onClick={openNotification(n)}
                    navigate={navigate}
                    onClose={onClose}
                  />
                ))
              )}
            </div>
          </>
        )}
      </div>

      <div className="border-t border-gray-100 p-2">
        <button
          onClick={() => {
            onClose();
            navigate('/activities?tab=notifications');
          }}
          className="w-full text-[11px] font-bold text-[#00A3FF] py-2 rounded-lg hover:bg-blue-50"
        >
          View all notifications →
        </button>
      </div>
    </div>
  );
}