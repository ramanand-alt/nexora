// client/src/components/Navbar.jsx (excerpt)
import { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Bell } from 'lucide-react';
import MessagesDropdown from './messages/MessagesDropdown';
import NotificationsDropdown from './notifications/NotificationsDropdown';

export default function Navbar({ token }) {
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(null); // 'messages' | 'notifications' | null
  const wrapperRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const isDesktop = typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;

  const handleMessages = () => {
    if (isDesktop) setOpenMenu((m) => (m === 'messages' ? null : 'messages'));
    else navigate('/messages');
  };

  const handleNotifications = () => {
    if (isDesktop) setOpenMenu((m) => (m === 'notifications' ? null : 'notifications'));
    else navigate('/activities?tab=notifications');
  };

  return (
    <div ref={wrapperRef} className="flex items-center gap-3 relative">
      <div className="relative">
        <button onClick={handleMessages} className="p-2 rounded-full hover:bg-gray-100">
          <MessageCircle size={20} />
        </button>
        {openMenu === 'messages' && isDesktop && (
          <MessagesDropdown token={token} onClose={() => setOpenMenu(null)} />
        )}
      </div>

      <div className="relative">
        <button onClick={handleNotifications} className="p-2 rounded-full hover:bg-gray-100">
          <Bell size={20} />
        </button>
        {openMenu === 'notifications' && isDesktop && (
          <NotificationsDropdown token={token} onClose={() => setOpenMenu(null)} />
        )}
      </div>
    </div>
  );
}