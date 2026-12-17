import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import SettingsPageShell from './SettingsPageShell';

const options = [
  { value: 'everyone', label: 'Everyone', description: 'Anyone can message you.' },
  { value: 'followers', label: 'People you follow', description: 'Only accounts you follow can message you.' },
  { value: 'nobody', label: 'Nobody', description: 'No one can start a message with you.' },
];

export default function MessagingSettings() {
  const { user, updateUser } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [whoCanMessage, setWhoCanMessage] = useState(
    user?.settings?.privacy?.whoCanMessage || 'everyone'
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const save = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await api.updateSettings({ privacy: { whoCanMessage } }, token);
      if (user) {
        updateUser({
          ...user,
          settings: {
            ...user.settings,
            ...result.settings,
            privacy: { ...user.settings?.privacy, whoCanMessage },
          },
        });
      }
      setMessage('Messaging preference saved.');
    } catch (requestError) {
      setError(requestError.message || 'Could not save your messaging preference.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsPageShell title="Inbox and Messaging">
      <section className="rounded-2xl border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <MessageCircle size={18} className="text-[#00A3FF]" /> Who can message you?
        </h2>
        <div className="space-y-2">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={whoCanMessage === option.value}
              onClick={() => setWhoCanMessage(option.value)}
              className={`w-full rounded-xl border p-3 text-left ${
                whoCanMessage === option.value
                  ? 'border-[#00A3FF] bg-blue-50 dark:bg-blue-950'
                  : 'border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800'
              }`}
            >
              <span className="block text-sm font-bold text-gray-800 dark:text-gray-100">{option.label}</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">{option.description}</span>
            </button>
          ))}
        </div>
      </section>
      {message && <p className="text-sm text-green-700 dark:text-green-400" role="status">{message}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="w-full rounded-xl bg-[#031A4A] py-3 font-bold text-white disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save'}
      </button>
    </SettingsPageShell>
  );
}
