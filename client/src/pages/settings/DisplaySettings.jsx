import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { applyTheme } from '../../lib/theme';
import SettingsPageShell from './SettingsPageShell';

const themes = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System default', icon: Monitor },
];

export default function DisplaySettings() {
  const { user, updateUser } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [theme, setTheme] = useState(
    user?.settings?.display?.theme || localStorage.getItem('nexora_theme') || 'system'
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    applyTheme(theme, { persist: false });
  }, [theme]);

  const save = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await api.updateSettings({ display: { theme } }, token);
      applyTheme(theme);
      if (user) {
        updateUser({
          ...user,
          settings: {
            ...user.settings,
            ...result.settings,
            display: { ...user.settings?.display, theme },
          },
        });
      }
      setMessage('Display preference saved.');
    } catch (requestError) {
      setError(requestError.message || 'Could not save your display preference.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsPageShell title="Display">
      <section className="rounded-2xl border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-3 text-base font-bold">Theme</h2>
        <div className="space-y-2">
          {themes.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              disabled={saving}
              onClick={() => setTheme(value)}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left disabled:opacity-50 ${
                theme === value
                  ? 'border-[#00A3FF] bg-blue-50 dark:bg-blue-950'
                  : 'border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800'
              }`}
            >
              <Icon size={18} className="text-[#00A3FF]" />
              <span className="text-sm font-bold text-gray-800 dark:text-gray-100">{label}</span>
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
