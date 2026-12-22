import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Crown, Loader2, Megaphone, Target, TrendingUp, Users, Wallet } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const GOALS = [
  ['applications', 'More Applications', 'Get more people to apply'],
  ['awareness', 'Brand Awareness', 'Reach more people'],
  ['traffic', 'Website Traffic', 'Send people to your website'],
  ['messages', 'More Messages', 'Get more business messages'],
  ['registrations', 'Event Registrations', 'Get more event registrations'],
];
const CTA_OPTIONS = [
  ['apply_now', 'Apply Now'], ['learn_more', 'Learn More'], ['call_now', 'Call Now'],
  ['message', 'Message'], ['visit_website', 'Visit Website'], ['register', 'Register'],
];
const LOCATIONS = ['Nepal', 'Kathmandu', 'Pokhara', 'Lalitpur', 'Bhaktapur', 'Chitwan', 'Butwal', 'Dharan', 'Birgunj'];

export default function PromotePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = localStorage.getItem('nexora_token');
  const { user } = useAuth();
  const itemType = params.get('type') || 'job';
  const itemId = params.get('id') || '';
  const [loading, setLoading] = useState(true);
  const [item, setItem] = useState(null);
  const [business, setBusiness] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    goal: 'awareness', headline: '', body: '', ctaType: 'apply_now',
    ctaUrl: '', ctaValue: '', locations: ['Nepal'], ageMin: 18, ageMax: 65,
    dailyBudget: 200, durationDays: 7, scheduleMode: 'continuous',
    businessHoursStart: '09:00', businessHoursEnd: '18:00', paymentMethod: 'riseup_pay',
  });
  const totalCost = Math.max(0, Number(form.dailyBudget) || 0) * Math.max(1, Number(form.durationDays) || 1);

  useEffect(() => {
    if (!itemId) {
      setError('Missing promotion item');
      setLoading(false);
      return;
    }
    api.promotePreview(itemType, itemId, token)
      .then((result) => {
        setItem(result.item);
        setBusiness(result.business);
        if (itemType === 'job') setForm((current) => ({ ...current, goal: 'applications', ctaType: 'apply_now', headline: result.item?.title ? `Join ${result.item.title}` : '' }));
        if (itemType === 'event') setForm((current) => ({ ...current, goal: 'registrations', ctaType: 'register', headline: result.item?.title || '' }));
        if (itemType === 'business') setForm((current) => ({ ...current, goal: 'awareness', ctaType: 'learn_more', headline: result.item?.brandName || result.item?.legalName || '' }));
      })
      .catch((requestError) => setError(requestError.message || 'Could not load promotion preview'))
      .finally(() => setLoading(false));
  }, [itemType, itemId, token]);

  const setField = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const toggleLocation = (location) => setForm((current) => ({
    ...current,
    locations: current.locations.includes(location)
      ? current.locations.filter((value) => value !== location)
      : [...current.locations, location],
  }));

  const submit = async () => {
    setError('');
    if (form.headline.trim().length < 3) return setError('Headline is required');
    if (Number(form.dailyBudget) < 50) return setError('Daily budget must be at least 50 NPR');
    if (Number(form.durationDays) < 1 || Number(form.durationDays) > 90) return setError('Duration must be 1-90 days');
    setSubmitting(true);
    try {
      const result = await api.initiatePromotion({
        itemType,
        itemRef: itemId,
        headline: form.headline,
        body: form.body,
        ctaType: form.ctaType,
        ctaUrl: form.ctaUrl,
        ctaValue: form.ctaValue,
        goal: form.goal,
        audience: { locations: form.locations, ageMin: Number(form.ageMin), ageMax: Number(form.ageMax) },
        dailyBudget: Number(form.dailyBudget),
        durationDays: Number(form.durationDays),
        schedule: { mode: form.scheduleMode, businessHoursStart: form.businessHoursStart, businessHoursEnd: form.businessHoursEnd },
        paymentMethod: form.paymentMethod,
      }, token);
      if (result.payment_url) window.location.href = result.payment_url;
      else navigate('/business', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Could not create promotion');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#F4F7FE]"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;

  const media = item?.postImageUrl || item?.bannerUrl || business?.logoUrl || business?.bannerUrl;
  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      <div className="sticky top-0 z-50 flex items-center gap-4 border-b border-gray-100 bg-white px-4 py-4">
        <button type="button" onClick={() => navigate(-1)} className="rounded-full bg-gray-50 p-2"><ArrowLeft size={20} /></button>
        <h1 className="text-lg font-bold text-gray-900">Promote {itemType}</h1>
      </div>
      <div className="mx-auto max-w-3xl space-y-5 p-4">
        {item && (
          <div className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-4">
            {media ? <img src={media} alt="" className="h-16 w-16 rounded-xl border object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-blue-50"><TrendingUp className="text-[#00A3FF]" /></div>}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase text-[#00A3FF]">{itemType}</p>
              <h3 className="truncate text-sm font-bold text-gray-900">{item.title || item.brandName || item.legalName}</h3>
              <p className="truncate text-xs text-gray-500">{business?.brandName || business?.legalName}</p>
            </div>
          </div>
        )}

        <section className="rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><Target size={16} className="text-[#00A3FF]" /> Campaign Goal</h2>
          <div className="space-y-2">
            {GOALS.map(([id, label, description]) => (
              <button type="button" key={id} onClick={() => setForm((current) => ({ ...current, goal: id }))} className={`w-full rounded-xl border p-3 text-left ${form.goal === id ? 'border-[#00A3FF] bg-blue-50' : 'border-gray-200'}`}>
                <p className="text-sm font-bold text-gray-800">{label}</p><p className="text-[11px] text-gray-500">{description}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Megaphone size={16} className="text-[#00A3FF]" /> Ad Content</h2>
          <label className="block text-xs font-bold text-gray-700">Headline *<input value={form.headline} onChange={setField('headline')} maxLength={80} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#00A3FF]" /></label>
          <label className="block text-xs font-bold text-gray-700">Body<textarea value={form.body} onChange={setField('body')} maxLength={300} rows={3} className="mt-1 w-full resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#00A3FF]" /></label>
          <p className="text-xs font-bold text-gray-700">Call-to-action</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CTA_OPTIONS.map(([id, label]) => <button type="button" key={id} onClick={() => setForm((current) => ({ ...current, ctaType: id }))} className={`rounded-lg border py-2 text-xs font-bold ${form.ctaType === id ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200 text-gray-600'}`}>{label}</button>)}
          </div>
          {(form.ctaType === 'learn_more' || form.ctaType === 'visit_website') && <input value={form.ctaUrl} onChange={setField('ctaUrl')} placeholder="https://..." className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />}
          {(form.ctaType === 'call_now' || form.ctaType === 'message') && <input value={form.ctaValue} onChange={setField('ctaValue')} placeholder={form.ctaType === 'call_now' ? '98XXXXXXXX' : 'Message template'} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />}
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Users size={16} className="text-[#00A3FF]" /> Audience</h2>
          <div className="flex flex-wrap gap-1.5">{LOCATIONS.map((location) => <button type="button" key={location} onClick={() => toggleLocation(location)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${form.locations.includes(location) ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200 text-gray-600'}`}>{location}</button>)}</div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-gray-700">Age Min<input type="number" min={13} max={100} value={form.ageMin} onChange={setField('ageMin')} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></label>
            <label className="text-xs font-bold text-gray-700">Age Max<input type="number" min={13} max={100} value={form.ageMax} onChange={setField('ageMax')} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></label>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Wallet size={16} className="text-[#00A3FF]" /> Budget & Schedule</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-gray-700">Daily Budget (NPR)<input type="number" min={50} value={form.dailyBudget} onChange={setField('dailyBudget')} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></label>
            <label className="text-xs font-bold text-gray-700">Duration (days)<input type="number" min={1} max={90} value={form.durationDays} onChange={setField('durationDays')} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setForm((current) => ({ ...current, scheduleMode: 'continuous' }))} className={`rounded-xl border py-2.5 text-xs font-bold ${form.scheduleMode === 'continuous' ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200'}`}>Continuous</button>
            <button type="button" onClick={() => setForm((current) => ({ ...current, scheduleMode: 'business_hours' }))} className={`rounded-xl border py-2.5 text-xs font-bold ${form.scheduleMode === 'business_hours' ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200'}`}>Business Hours</button>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Crown size={16} className="text-amber-500" /> Payment Summary</h2>
          <div className="rounded-xl bg-gray-50 p-4 text-sm">
            <div className="flex justify-between"><span>Duration</span><b>{form.durationDays} days</b></div>
            <div className="mt-2 flex justify-between border-t pt-2"><span className="font-bold">Total</span><b className="text-lg text-[#00A3FF]">NPR {totalCost.toLocaleString()}</b></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setForm((current) => ({ ...current, paymentMethod: 'riseup_pay' }))} className={`rounded-xl border p-3 text-left ${form.paymentMethod === 'riseup_pay' ? 'border-[#00A3FF] bg-blue-50' : 'border-gray-200'}`}><b className="block text-sm">Riseup Pay</b><span className="text-[10px] text-gray-500">Balance: {user?.coins || 0} NXC</span></button>
            <button type="button" onClick={() => setForm((current) => ({ ...current, paymentMethod: 'khalti' }))} className={`rounded-xl border p-3 text-left ${form.paymentMethod === 'khalti' ? 'border-[#00A3FF] bg-blue-50' : 'border-gray-200'}`}><b className="block text-sm">Khalti</b><span className="text-[10px] text-gray-500">Pay with Khalti</span></button>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button type="button" onClick={submit} disabled={submitting || (form.paymentMethod === 'riseup_pay' && (user?.coins || 0) < totalCost)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A3FF] py-3 text-sm font-bold text-white disabled:opacity-50">
            {submitting ? <><Loader2 size={14} className="animate-spin" /> Creating...</> : form.paymentMethod === 'khalti' ? `Continue to Khalti - NPR ${totalCost.toLocaleString()}` : `Pay ${totalCost.toLocaleString()} NXC with Riseup Pay`}
          </button>
        </section>
      </div>
    </div>
  );
}
