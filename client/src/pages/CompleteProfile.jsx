import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import UsernameInput from '../components/UsernameInput';

const COUNTRIES = ['Nepal', 'India', 'China', 'USA', 'UK', 'Australia', 'Other'];
const NP_PROVINCES = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'];

export default function CompleteProfile() {
  const navigate = useNavigate();
  const { token, updateUser } = useAuth();
  const [form, setForm] = useState({
    username: '',
    dob: '',
    mobile: '',
    country: 'Nepal',
    province: '',
    district: '',
    municipality: '',
    tole: '',
  });
  const [missing, setMissing] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    api.me(token)
      .then((response) => {
        const user = response?.user || {};
        setForm({
          username: user.username || '',
          dob: user.dob ? String(user.dob).slice(0, 10) : '',
          mobile: user.mobile && !String(user.mobile).startsWith('g_') ? user.mobile : '',
          country: user.country || 'Nepal',
          province: user.province || '',
          district: user.district || '',
          municipality: user.municipality || '',
          tole: user.tole || '',
        });
        setMissing(user.profileMissingFields || []);
      })
      .catch(() => setError('Could not load profile details'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!loading && missing.length === 0) navigate('/home', { replace: true });
  }, [loading, missing, navigate]);

  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const validate = () => {
    if (missing.includes('username') && !/^[a-z0-9._]{3,30}$/.test(form.username.trim().toLowerCase())) {
      return 'Username must be 3–30 characters (letters, numbers, dots, underscores)';
    }
    if (missing.includes('dob') && !form.dob) return 'Date of Birth is required';
    if (missing.includes('mobile') && !/^\+?\d{7,15}$/.test(form.mobile.trim())) return 'Enter a valid mobile number';
    for (const field of ['country', 'province', 'district', 'municipality', 'tole']) {
      if (missing.includes(field) && !form[field].trim()) return `${field} is required`;
    }
    return '';
  };

  const submit = async () => {
    const validationError = validate();
    if (validationError) return setError(validationError);
    setSaving(true);
    setError('');
    try {
      const payload = {};
      if (missing.includes('username')) payload.username = form.username.trim().toLowerCase();
      if (missing.includes('dob')) payload.dob = form.dob;
      if (missing.includes('mobile')) payload.mobile = form.mobile.trim();
      if (missing.includes('country')) payload.country = form.country.trim();
      if (missing.includes('province')) payload.province = form.province.trim();
      if (missing.includes('district')) payload.district = form.district.trim();
      if (missing.includes('municipality')) payload.municipality = form.municipality.trim();
      if (missing.includes('tole')) payload.tole = form.tole.trim();
      if (missing.some((field) => ['country', 'province', 'district', 'municipality', 'tole'].includes(field))) {
        payload.address = [form.tole, form.municipality, form.district, form.province, form.country].map((part) => part.trim()).filter(Boolean).join(', ');
      }

      const response = await api.updateProfile(payload, token);
      if (response?.user) updateUser(response.user);
      navigate('/home', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#F4F7FE]"><Loader2 className="animate-spin text-[#00A3FF]" size={28} /></div>;
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F4F7FE] p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00A3FF] text-white"><CheckCircle2 size={24} /></div>
          <h1 className="text-xl font-bold text-gray-900">Complete your profile</h1>
          <p className="mt-1 text-sm text-gray-500">{missing.length} field{missing.length === 1 ? '' : 's'} left to fill.</p>
        </div>
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="space-y-4">
          {missing.includes('username') && (
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">Username *</label>
              <UsernameInput
                value={form.username}
                onChange={(username) => setForm((current) => ({ ...current, username }))}
                token={token}
              />
            </div>
          )}
          {missing.includes('dob') && (
            <div><label className="mb-1 block text-xs font-bold text-gray-700">Date of Birth *</label><input type="date" value={form.dob} onChange={set('dob')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
          )}
          {missing.includes('mobile') && (
            <div><label className="mb-1 block text-xs font-bold text-gray-700">Mobile Number *</label><input type="tel" value={form.mobile} onChange={set('mobile')} placeholder="98XXXXXXXX" className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
          )}
          {missing.includes('country') && (
            <div><label className="mb-1 block text-xs font-bold text-gray-700">Country *</label><select value={form.country} onChange={set('country')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm">{COUNTRIES.map((country) => <option key={country}>{country}</option>)}</select></div>
          )}
          {missing.includes('province') && (
            <div><label className="mb-1 block text-xs font-bold text-gray-700">Province / State *</label>{form.country === 'Nepal' ? <select value={form.province} onChange={set('province')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"><option value="">Select province</option>{NP_PROVINCES.map((province) => <option key={province}>{province}</option>)}</select> : <input value={form.province} onChange={set('province')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />}</div>
          )}
          {missing.includes('district') && (
            <div><label className="mb-1 block text-xs font-bold text-gray-700">District *</label><input value={form.district} onChange={set('district')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
          )}
          {missing.includes('municipality') && (
            <div><label className="mb-1 block text-xs font-bold text-gray-700">Municipality / Rural Municipality *</label><input value={form.municipality} onChange={set('municipality')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
          )}
          {missing.includes('tole') && (
            <div><label className="mb-1 block text-xs font-bold text-gray-700">Tole / Street *</label><input value={form.tole} onChange={set('tole')} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></div>
          )}
          <button onClick={submit} disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A3FF] py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : 'Save & Continue'}</button>
        </div>
      </div>
    </main>
  );
}
