import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { applyTheme } from '../../lib/theme';
import SettingsPageShell from './SettingsPageShell';
// import { useVoiceWake } from '../../context/VoiceWakeContext';

const themes = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System default', icon: Monitor },
];

export default function DisplaySettings() {
  const { user, updateUser } = useAuth();
  // const { wakeEnabled, setWakeEnabled, supported, permission } = useVoiceWake();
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
      <section className="rounded-2xl border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-3 text-base font-bold">Nexon AI Wake Word</h2>
        {/* <p className="mb-3 text-xs text-gray-500">
          Say "Hi Nexo", "Hey Nexon", or "Nexora" to open the voice assistant.
          {!supported && ' Speech recognition is not supported in this browser.'}
          {permission === 'denied' && ' Microphone permission was denied — allow it in your browser settings.'}
        </p> */}
        {/* <button
          type="button"
          onClick={() => setWakeEnabled((enabled) => !enabled)}
          disabled={!supported}
          className={`relative h-6 w-12 rounded-full transition-colors ${wakeEnabled ? 'bg-[#00A3FF]' : 'bg-gray-300'} disabled:opacity-40`}
          aria-pressed={wakeEnabled}
        >
          <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${wakeEnabled ? 'left-7' : 'left-1'}`} />
        </button> */}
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
