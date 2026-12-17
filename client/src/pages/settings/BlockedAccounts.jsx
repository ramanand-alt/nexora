import { useEffect, useState } from 'react';
import { ShieldBan } from 'lucide-react';
import { api } from '../../lib/api';
import SettingsPageShell from './SettingsPageShell';

export default function BlockedAccounts() {
  const token = localStorage.getItem('nexora_token');
  const [blocked, setBlocked] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.getBlockedUsers(token)
      .then((users) => {
        if (active) setBlocked(users);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Could not load blocked accounts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const unblock = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await api.unblockUser(id, token);
      setBlocked((current) => current.filter((user) => user._id !== id));
    } catch (requestError) {
      setError(requestError.message || 'Could not unblock this account.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <SettingsPageShell title="Blocked Accounts">
      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900">
        {loading ? (
          <p className="p-6 text-center text-sm text-gray-400">Loading blocked accounts…</p>
        ) : blocked.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-gray-500">
            <ShieldBan size={24} /> No blocked accounts
          </div>
        ) : blocked.map((user) => (
          <div key={user._id} className="flex items-center gap-3 border-b border-gray-50 p-3 last:border-0 dark:border-gray-800">
            {user.profileImageUrl ? (
              <img src={user.profileImageUrl} className="h-10 w-10 rounded-full object-cover" alt="" />
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-[#00A3FF] dark:bg-blue-950">
                {(user.name || '?').slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-gray-900 dark:text-gray-100">{user.name}</p>
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">{user.occupation || 'Member'}</p>
            </div>
            <button
              type="button"
              onClick={() => unblock(user._id)}
              disabled={Boolean(busyId)}
              className="rounded-lg bg-[#00A3FF] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
            >
              {busyId === user._id ? 'Unblocking…' : 'Unblock'}
            </button>
          </div>
        ))}
      </section>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </SettingsPageShell>
  );
}
