import { useState } from 'react';
import { AlertTriangle, Lock, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import SettingsPageShell from './SettingsPageShell';

const inputClass = 'w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800';

export default function AccountSettings() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const changePassword = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.newPassword !== password.confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await api.changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      }, token);
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage('Password changed successfully.');
    } catch (requestError) {
      setError(requestError.message || 'Could not change your password.');
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async () => {
    if (!window.confirm('Deactivate your account? You will be signed out on all devices.')) return;
    setAction('deactivate');
    setError('');
    try {
      await api.deactivateAccount(token);
      logout();
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Could not deactivate your account.');
      setAction('');
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm('Permanently delete your account? This cannot be undone.')) return;
    setAction('delete');
    setError('');
    try {
      await api.deleteAccount(token);
      logout();
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Could not delete your account.');
      setAction('');
    }
  };

  return (
    <SettingsPageShell title="Account">
      <section className="rounded-2xl border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <User size={18} className="text-[#00A3FF]" /> Account information
        </h2>
        <p className="text-sm text-gray-700 dark:text-gray-300"><b>Name:</b> {user?.name || '—'}</p>
        <p className="text-sm text-gray-700 dark:text-gray-300"><b>Email:</b> {user?.email || '—'}</p>
        <p className="text-sm text-gray-700 dark:text-gray-300"><b>Mobile:</b> {user?.mobile || '—'}</p>
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <Lock size={18} className="text-[#00A3FF]" /> Change password
        </h2>
        <form onSubmit={changePassword} className="space-y-3">
          <input
            type="password"
            autoComplete="current-password"
            required
            placeholder="Current password"
            value={password.currentPassword}
            onChange={(event) => setPassword((previous) => ({ ...previous, currentPassword: event.target.value }))}
            className={inputClass}
          />
          <input
            type="password"
            autoComplete="new-password"
            minLength={6}
            maxLength={128}
            required
            placeholder="New password (at least 6 characters)"
            value={password.newPassword}
            onChange={(event) => setPassword((previous) => ({ ...previous, newPassword: event.target.value }))}
            className={inputClass}
          />
          <input
            type="password"
            autoComplete="new-password"
            minLength={6}
            maxLength={128}
            required
            placeholder="Confirm new password"
            value={password.confirmPassword}
            onChange={(event) => setPassword((previous) => ({ ...previous, confirmPassword: event.target.value }))}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#00A3FF] py-2.5 font-bold text-white disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Update Password'}
          </button>
        </form>
      </section>

      {message && <p className="text-sm text-green-700 dark:text-green-400" role="status">{message}</p>}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      <section className="space-y-3 rounded-2xl border border-red-100 bg-white p-6 dark:border-red-950 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-base font-bold text-red-600">
          <AlertTriangle size={18} /> Danger zone
        </h2>
        <button
          type="button"
          onClick={deactivate}
          disabled={Boolean(action)}
          className="w-full rounded-xl border border-amber-300 py-2.5 font-bold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
        >
          {action === 'deactivate' ? 'Deactivating…' : 'Deactivate Account'}
        </button>
        <button
          type="button"
          onClick={deleteAccount}
          disabled={Boolean(action)}
          className="w-full rounded-xl border border-red-300 py-2.5 font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          {action === 'delete' ? 'Deleting…' : 'Delete Account Permanently'}
        </button>
      </section>
    </SettingsPageShell>
  );
}
