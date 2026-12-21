import { useEffect, useState } from 'react';
import { AlertTriangle, Lock, Save, Loader2, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import SettingsPageShell from './SettingsPageShell';
import UsernameInput from '../../components/UsernameInput';
import DeleteAccountModal from '../../components/DeleteAccountModal';

const COUNTRIES = ['Nepal', 'India', 'China', 'USA', 'UK', 'Australia', 'Other'];
const NP_PROVINCES = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'];
const DAY_MS = 24 * 60 * 60 * 1000;

const daysUntil = (date, days) => {
  if (!date) return 0;
  const remaining = days * DAY_MS - (Date.now() - new Date(date).getTime());
  return remaining > 0 ? Math.ceil(remaining / DAY_MS) : 0;
};

export default function AccountSettings() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [account, setAccount] = useState({
    name: '', email: '', mobile: '', username: '', country: 'Nepal',
    province: '', district: '', municipality: '', tole: '',
  });
  const [savingAccount, setSavingAccount] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const [action, setAction] = useState('');
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivateAgreed, setDeactivateAgreed] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    setAccount({
      name: user.name || '',
      email: user.email || '',
      mobile: user.mobile && !String(user.mobile).startsWith('g_') ? user.mobile : '',
      username: user.username || '',
      country: user.country || 'Nepal',
      province: user.province || '',
      district: user.district || '',
      municipality: user.municipality || '',
      tole: user.tole || '',
    });
  }, [user]);

  const nameDaysLeft = daysUntil(user?.nameChangedAt, 7);
  const usernameDaysLeft = daysUntil(user?.usernameChangedAt, 15);
  const setField = (key) => (event) => setAccount((current) => ({ ...current, [key]: event.target.value }));
  const trim = (value) => String(value || '').trim();

  const saveAccount = async () => {
    setSavingAccount(true);
    setError('');
    setMessage('');
    try {
      const payload = {};
      if (trim(account.name) !== (user?.name || '')) payload.name = trim(account.name);
      if (trim(account.email).toLowerCase() !== (user?.email || '').toLowerCase()) payload.email = trim(account.email).toLowerCase();
      if (trim(account.mobile) !== (user?.mobile && !String(user.mobile).startsWith('g_') ? user.mobile : '')) payload.mobile = trim(account.mobile);
      if (trim(account.username).toLowerCase() !== (user?.username || '')) payload.username = trim(account.username).toLowerCase();

      const addressChanged =
        trim(account.country) !== (user?.country || 'Nepal') ||
        trim(account.province) !== (user?.province || '') ||
        trim(account.district) !== (user?.district || '') ||
        trim(account.municipality) !== (user?.municipality || '') ||
        trim(account.tole) !== (user?.tole || '');
      if (addressChanged) {
        payload.country = trim(account.country);
        payload.province = trim(account.province);
        payload.district = trim(account.district);
        payload.municipality = trim(account.municipality);
        payload.tole = trim(account.tole);
        payload.address = [account.tole, account.municipality, account.district, account.province, account.country]
          .map(trim).filter(Boolean).join(', ');
      }
      if (Object.keys(payload).length === 0) {
        setMessage('No changes to save.');
        return;
      }

      const response = await api.updateAccount(payload, token);
      if (response?.user) {
        setUser?.(response.user);
        localStorage.setItem('nexora_user', JSON.stringify(response.user));
      }
      setMessage('Account details updated.');
    } catch (requestError) {
      setError(requestError.message || 'Could not save account details.');
    } finally {
      setSavingAccount(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.newPassword !== password.confirmPassword) return setError('New passwords do not match.');
    setSavingPassword(true);
    try {
      await api.changePassword({ currentPassword: password.currentPassword, newPassword: password.newPassword }, token);
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage('Password changed successfully.');
    } catch (requestError) {
      setError(requestError.message || 'Could not change your password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const openDeactivate = () => {
    setDeactivateAgreed(false);
    setShowDeactivateModal(true);
  };

  const confirmDeactivate = async () => {
    if (!deactivateAgreed) return;
    setAction('deactivate');
    setError('');
    try {
      await api.deactivateAccount({ acceptedTerms: true }, token);
      logout();
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Could not deactivate your account.');
      setAction('');
    }
  };

  return (
    <SettingsPageShell title="Account">
      <section className="rounded-2xl border border-gray-100 bg-white p-6 space-y-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-base font-bold"><User size={18} className="text-[#00A3FF]" /> Account information</h2>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">{error}</p>}
        {message && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700" role="status">{message}</p>}

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-700">Full Name</label>
          <input value={account.name} onChange={setField('name')} disabled={nameDaysLeft > 0} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm disabled:opacity-60" />
          {nameDaysLeft > 0 && <p className="mt-1 text-[11px] font-semibold text-amber-600">You can change your name again in {nameDaysLeft} day{nameDaysLeft === 1 ? '' : 's'}.</p>}
        </div>
        <div><label className="mb-1 block text-xs font-bold text-gray-700">Email</label><input type="email" value={account.email} onChange={setField('email')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
        <div><label className="mb-1 block text-xs font-bold text-gray-700">Mobile Number</label><input type="tel" value={account.mobile} onChange={setField('mobile')} placeholder="98XXXXXXXX" className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-700">Username</label>
          {usernameDaysLeft > 0 ? (
            <>
              <input value={account.username} disabled className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm opacity-60" />
              <p className="mt-1 text-[11px] font-semibold text-amber-600">You can change your username again in {usernameDaysLeft} day{usernameDaysLeft === 1 ? '' : 's'}.</p>
            </>
          ) : (
            <UsernameInput value={account.username} onChange={(username) => setAccount((current) => ({ ...current, username }))} token={token} />
          )}
        </div>

        <div className="border-t border-gray-100 pt-3">
          <p className="mb-2 text-xs font-bold text-gray-700">Address</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div><label className="mb-1 block text-[10px] font-bold text-gray-500">Country</label><select value={account.country} onChange={setField('country')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm">{COUNTRIES.map((country) => <option key={country}>{country}</option>)}</select></div>
            <div><label className="mb-1 block text-[10px] font-bold text-gray-500">Province / State</label>{account.country === 'Nepal' ? <select value={account.province} onChange={setField('province')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"><option value="">Select province</option>{NP_PROVINCES.map((province) => <option key={province}>{province}</option>)}</select> : <input value={account.province} onChange={setField('province')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />}</div>
            <div><label className="mb-1 block text-[10px] font-bold text-gray-500">District</label><input value={account.district} onChange={setField('district')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
            <div><label className="mb-1 block text-[10px] font-bold text-gray-500">Municipality / Rural Municipality</label><input value={account.municipality} onChange={setField('municipality')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
            <div className="sm:col-span-2"><label className="mb-1 block text-[10px] font-bold text-gray-500">Tole / Street</label><input value={account.tole} onChange={setField('tole')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
          </div>
        </div>
        <button onClick={saveAccount} disabled={savingAccount} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A3FF] py-3 text-sm font-bold text-white disabled:opacity-50">
          {savingAccount ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : <><Save size={16} /> Save Account Details</>}
        </button>
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Lock size={18} className="text-[#00A3FF]" /> Change password</h2>
        <form onSubmit={changePassword} className="space-y-3">
          <input type="password" required placeholder="Current password" value={password.currentPassword} onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />
          <input type="password" required minLength={6} maxLength={128} placeholder="New password" value={password.newPassword} onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />
          <input type="password" required minLength={6} maxLength={128} placeholder="Confirm new password" value={password.confirmPassword} onChange={(event) => setPassword((current) => ({ ...current, confirmPassword: event.target.value }))} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />
          <button type="submit" disabled={savingPassword} className="w-full rounded-xl bg-[#00A3FF] py-2.5 font-bold text-white disabled:opacity-50">{savingPassword ? 'Saving…' : 'Update Password'}</button>
        </form>
      </section>

      <section className="space-y-3 rounded-2xl border border-red-100 bg-white p-6 dark:border-red-950 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-base font-bold text-red-600"><AlertTriangle size={18} /> Danger zone</h2>
        <button type="button" onClick={openDeactivate} disabled={Boolean(action)} className="w-full rounded-xl border border-amber-300 py-2.5 font-bold text-amber-700 disabled:opacity-50">Deactivate Account</button>
        <button type="button" onClick={() => setShowDeleteModal(true)} disabled={Boolean(action)} className="w-full rounded-xl border border-red-300 py-2.5 font-bold text-red-600 disabled:opacity-50">Delete Account Permanently</button>
      </section>
      {showDeactivateModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="deactivate-title" className="w-full max-w-md rounded-2xl bg-white p-6 text-gray-900 shadow-2xl">
            <h2 id="deactivate-title" className="mb-3 text-lg font-bold">Deactivate Account</h2>
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              <p className="mb-1 font-bold">What happens when you deactivate:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Your profile and account access will be hidden immediately.</li>
                <li>Your data is not scheduled for deletion and you can reactivate by signing in again.</li>
                <li>Messages and content already shared with others may remain visible.</li>
              </ul>
            </div>
            <label className="mb-5 flex cursor-pointer items-start gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={deactivateAgreed} onChange={(event) => setDeactivateAgreed(event.target.checked)} className="mt-0.5 h-4 w-4" />
              <span>I have read this information and agree to deactivate my account.</span>
            </label>
            {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowDeactivateModal(false)} disabled={Boolean(action)} className="flex-1 rounded-xl bg-gray-100 py-2.5 text-sm font-bold text-gray-600 disabled:opacity-50">Cancel</button>
              <button type="button" onClick={confirmDeactivate} disabled={!deactivateAgreed || Boolean(action)} className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-50">
                {action === 'deactivate' ? 'Deactivating…' : 'Deactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showDeleteModal && (
        <DeleteAccountModal
          user={user}
          token={token}
          onClose={() => setShowDeleteModal(false)}
          onDeleted={() => {
            setShowDeleteModal(false);
            logout();
            navigate('/login', { replace: true });
          }}
        />
      )}
    </SettingsPageShell>
  );
}
