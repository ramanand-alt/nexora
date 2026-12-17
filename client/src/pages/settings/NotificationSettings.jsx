import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import SettingsPageShell from './SettingsPageShell';

const labels = {
  newFollowers: 'New followers',
  likes: 'Post likes',
  comments: 'Comments and replies',
  shares: 'Shares',
  suggestions: 'Friend suggestions',
  events: 'Event invitations and results',
};

function getPreferences(user) {
  return Object.fromEntries(
    Object.keys(labels).map((key) => [key, user?.settings?.notifications?.[key] ?? true])
  );
}

export default function NotificationSettings() {
  const { user, updateUser } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [notifications, setNotifications] = useState(() => getPreferences(user));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const save = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await api.updateSettings({ notifications }, token);
      if (user) {
        updateUser({
          ...user,
          settings: {
            ...user.settings,
            ...result.settings,
            notifications: { ...user.settings?.notifications, ...notifications },
          },
        });
      }
      setMessage('Notification preferences saved.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save notification preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsPageShell title="Notifications">
      <section className="rounded-2xl border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-900 dark:text-gray-100">
          <Bell size={18} className="text-[#00A3FF]" /> Notification preferences
        </h2>
        {Object.entries(labels).map(([key, label]) => (
          <div key={key} className="flex items-center justify-between border-b border-gray-50 py-3 last:border-0 dark:border-gray-800">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{label}</span>
            <button
              type="button"
              role="switch"
              aria-checked={notifications[key]}
              aria-label={label}
              onClick={() => setNotifications((previous) => ({ ...previous, [key]: !previous[key] }))}
              className={`relative h-6 w-12 rounded-full transition-colors ${notifications[key] ? 'bg-[#00A3FF]' : 'bg-gray-300 dark:bg-gray-700'}`}
            >
              <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${notifications[key] ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
        ))}
      </section>

      {message && <p className="text-sm text-green-700 dark:text-green-400" role="status">{message}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="w-full rounded-xl bg-[#031A4A] py-3 font-bold text-white disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save Preferences'}
      </button>
    </SettingsPageShell>
  );
}
