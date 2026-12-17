import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  FileText,
  HelpCircle,
  LogOut,
  MessageCircle,
  Monitor,
  ShieldBan,
  User,
  Brain,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const items = [
  { key: 'notifications', label: 'Notifications', icon: Bell, path: '/settings/notifications' },
  { key: 'account', label: 'Account', icon: User, path: '/settings/account' },
  { key: 'blocked', label: 'Blocked Accounts', icon: ShieldBan, path: '/settings/blocked' },
  { key: 'messaging', label: 'Inbox and Messaging', icon: MessageCircle, path: '/settings/messaging' },
  { key: 'display', label: 'Display', icon: Monitor, path: '/settings/display' },
  { key: 'help', label: 'Help and Support', icon: HelpCircle, path: '/settings/help' },
  { key: 'terms', label: 'Terms and Policies', icon: FileText, path: '/settings/terms' },
  { key: 'privacy', label: 'Privacy Centre', icon: FileText, path: '/settings/privacy' },
  { key: 'nexon-memory', label: 'Nexon AI Memory', icon: Brain, path: '/settings/nexon-memory' },
];

export default function Settings() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24 font-sans dark:bg-gray-950">
      <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-gray-100 bg-white px-4 py-4 dark:border-gray-800 dark:bg-gray-900">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-full bg-gray-50 p-2 transition hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700"
          aria-label="Go back"
        >
          <ArrowLeft size={20} className="text-gray-700 dark:text-gray-200" />
        </button>
        <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">Settings</h1>
      </header>

      <main className="mx-auto max-w-2xl space-y-3 p-4">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => navigate(item.path)}
            className="flex w-full items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 text-left transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#00A3FF] dark:bg-blue-950">
              <item.icon size={18} />
            </span>
            <span className="flex-1 text-sm font-bold text-gray-800 dark:text-gray-100">{item.label}</span>
            <span className="text-gray-300 dark:text-gray-500" aria-hidden="true">›</span>
          </button>
        ))}

        <div className="rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 py-3 font-bold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950"
          >
            <LogOut size={18} /> Log Out
          </button>
        </div>
      </main>
    </div>
  );
}
