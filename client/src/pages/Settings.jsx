import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Bell, User, ShieldBan, MessageCircle,
  Monitor, HelpCircle, FileText, LogOut, MessageSquarePlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import FeedbackModal from '../components/FeedbackModal';

const ITEMS = [
  { key: 'notifications', label: 'Notifications', icon: Bell, path: '/settings/notifications' },
  { key: 'account', label: 'Account', icon: User, path: '/settings/account' },
  { key: 'blocked', label: 'Blocked Accounts', icon: ShieldBan, path: '/settings/blocked' },
  { key: 'inbox', label: 'Inbox and Messaging', icon: MessageCircle, path: '/settings/messaging' },
  { key: 'display', label: 'Display', icon: Monitor, path: '/settings/display' },
  { key: 'help', label: 'Help and Support', icon: HelpCircle, path: '/settings/help' },
  { key: 'terms', label: 'Terms and Policies', icon: FileText, path: '/settings/terms' },
  { key: 'privacy', label: 'Privacy Centre', icon: FileText, path: '/settings/privacy' },
];

export default function Settings() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24 font-sans">
      <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
        <button onClick={() => navigate(-1)} className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition">
          <ArrowLeft size={20} className="text-gray-700" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">Settings</h1>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-3">
        {ITEMS.map((item) => (
          <button
            key={item.key}
            onClick={() => navigate(item.path)}
            className="w-full flex items-center gap-3 bg-white rounded-2xl p-4 border border-gray-100 hover:bg-gray-50 transition text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#00A3FF] flex items-center justify-center">
              <item.icon size={18} />
            </div>
            <span className="flex-1 text-sm font-bold text-gray-800">{item.label}</span>
            <span className="text-gray-300">›</span>
          </button>
        ))}

        {/* Feedback — opens the modal instead of navigating */}
        <button
          onClick={() => setFeedbackOpen(true)}
          className="w-full flex items-center gap-3 bg-white rounded-2xl p-4 border border-gray-100 hover:bg-gray-50 transition text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#00A3FF] flex items-center justify-center">
            <MessageSquarePlus size={18} />
          </div>
          <span className="flex-1 text-sm font-bold text-gray-800">Send Feedback</span>
          <span className="text-gray-300">›</span>
        </button>

        <div className="bg-white rounded-2xl p-4 border border-gray-100">
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full flex items-center justify-center gap-2 border border-red-200 text-red-600 py-3 rounded-xl font-bold hover:bg-red-50 transition"
          >
            <LogOut size={18} /> Log Out
          </button>
        </div>
      </div>

      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
}