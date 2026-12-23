import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calculator, Loader2, Megaphone, Target, TrendingUp, Users } from 'lucide-react';
import { api } from '../lib/api';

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
const BASE_PRICE_PER_DAY = 100;
const DISCOUNT_PERCENT = 20;
const VAT_PERCENT = 13;
const MIN_DAYS = 2;
const MAX_DAYS = 30;
const money = (value) => `NPR ${value.toLocaleString('en-NP', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function calcPrice(days) {
  const original = BASE_PRICE_PER_DAY * days;
  const afterDiscount = original * (1 - DISCOUNT_PERCENT / 100);
  const vatAmount = afterDiscount * VAT_PERCENT / 100;
  return { original, discountAmount: original - afterDiscount, taxable: afterDiscount, vatAmount, total: afterDiscount + vatAmount };
}

export default function PromotePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = localStorage.getItem('nexora_token');
  const itemType = params.get('type') || 'job';
  const itemId = params.get('id') || '';
  const [loading, setLoading] = useState(true);
  const [item, setItem] = useState(null);
  const [business, setBusiness] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    goal: 'applications', headline: '', body: '', ctaType: 'apply_now', ctaUrl: '', ctaValue: '',
    locations: ['Nepal'], ageMin: 18, ageMax: 65, days: 7,
    scheduleMode: 'continuous', businessHoursStart: '09:00', businessHoursEnd: '18:00',
  });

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
  const price = calcPrice(form.days);

  const submitDraft = async () => {
    setError('');
    if (form.headline.trim().length < 3) return setError('Headline is required');
    if (!form.locations.length) return setError('Select at least one audience location');
    setSaving(true);
    try {
      const result = await api.promoteDraft({
        itemType,
        itemRef: itemId,
        headline: form.headline.trim(),
        body: form.body.trim(),
        ctaType: form.ctaType,
        ctaUrl: form.ctaUrl.trim(),
        ctaValue: form.ctaValue.trim(),
        goal: form.goal,
        audience: { locations: form.locations, ageMin: Number(form.ageMin), ageMax: Number(form.ageMax) },
        days: Number(form.days),
        dailyBudget: BASE_PRICE_PER_DAY,
        schedule: { mode: form.scheduleMode, businessHoursStart: form.businessHoursStart, businessHoursEnd: form.businessHoursEnd },
      }, token);
      navigate(`/business/promote/pay/${result.promotionId}`);
    } catch (requestError) {
      setError(requestError.message || 'Failed to save promotion');
    } finally {
      setSaving(false);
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
            <div className="min-w-0"><p className="text-[10px] font-bold uppercase text-[#00A3FF]">{itemType}</p><h3 className="truncate text-sm font-bold text-gray-900">{item.title || item.brandName || item.legalName}</h3><p className="truncate text-xs text-gray-500">{business?.brandName || business?.legalName}</p></div>
          </div>
        )}

        <section className="rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><Target size={16} className="text-[#00A3FF]" /> Campaign Goal</h2>
          <div className="space-y-2">{GOALS.map(([id, label, description]) => <button type="button" key={id} onClick={() => setForm((current) => ({ ...current, goal: id }))} className={`w-full rounded-xl border p-3 text-left ${form.goal === id ? 'border-[#00A3FF] bg-blue-50' : 'border-gray-200'}`}><p className="text-sm font-bold text-gray-800">{label}</p><p className="text-[11px] text-gray-500">{description}</p></button>)}</div>
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Megaphone size={16} className="text-[#00A3FF]" /> Ad Content</h2>
          <label className="block text-xs font-bold text-gray-700">Headline *<input value={form.headline} onChange={setField('headline')} maxLength={80} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></label>
          <label className="block text-xs font-bold text-gray-700">Body<textarea value={form.body} onChange={setField('body')} maxLength={300} rows={3} className="mt-1 w-full resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></label>
          <p className="text-xs font-bold text-gray-700">Call-to-action</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{CTA_OPTIONS.map(([id, label]) => <button type="button" key={id} onClick={() => setForm((current) => ({ ...current, ctaType: id }))} className={`rounded-lg border py-2 text-xs font-bold ${form.ctaType === id ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200 text-gray-600'}`}>{label}</button>)}</div>
          {(form.ctaType === 'learn_more' || form.ctaType === 'visit_website') && <input value={form.ctaUrl} onChange={setField('ctaUrl')} placeholder="https://..." className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />}
          {(form.ctaType === 'call_now' || form.ctaType === 'message') && <input value={form.ctaValue} onChange={setField('ctaValue')} placeholder={form.ctaType === 'call_now' ? '98XXXXXXXX' : 'Message template'} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />}
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Users size={16} className="text-[#00A3FF]" /> Audience</h2>
          <div className="flex flex-wrap gap-1.5">{LOCATIONS.map((location) => <button type="button" key={location} onClick={() => toggleLocation(location)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${form.locations.includes(location) ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200 text-gray-600'}`}>{location}</button>)}</div>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-bold text-gray-700">Age Min<input type="number" min={13} max={100} value={form.ageMin} onChange={setField('ageMin')} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></label><label className="text-xs font-bold text-gray-700">Age Max<input type="number" min={13} max={100} value={form.ageMax} onChange={setField('ageMax')} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" /></label></div>
        </section>

        <section className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Calculator size={16} className="text-[#00A3FF]" /> Pricing & Duration</h2>
          <div className="flex items-end justify-between"><label className="text-xs font-bold text-gray-700">Duration</label><div className="text-2xl font-extrabold text-[#00A3FF]">{form.days} <span className="text-xs text-gray-500">days</span></div></div>
          <input type="range" min={MIN_DAYS} max={MAX_DAYS} step={1} value={form.days} onChange={(event) => setForm((current) => ({ ...current, days: Number(event.target.value) }))} className="w-full accent-[#00A3FF]" />
          <div className="flex justify-between text-[10px] text-gray-500"><span>{MIN_DAYS} days · Minimum</span><span>{MAX_DAYS} days · Maximum</span></div>
          <div className="flex flex-wrap gap-1.5">{[2, 3, 7, 15, 30].map((days) => <button type="button" key={days} onClick={() => setForm((current) => ({ ...current, days }))} className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${form.days === days ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200 text-gray-600'}`}>{days} Days</button>)}</div>

          <div><p className="mb-2 text-xs font-bold text-gray-700">Schedule</p><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setForm((current) => ({ ...current, scheduleMode: 'continuous' }))} className={`rounded-xl border py-2.5 text-xs font-bold ${form.scheduleMode === 'continuous' ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200'}`}>Continuous</button><button type="button" onClick={() => setForm((current) => ({ ...current, scheduleMode: 'business_hours' }))} className={`rounded-xl border py-2.5 text-xs font-bold ${form.scheduleMode === 'business_hours' ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200'}`}>Business Hours Only</button></div></div>
          {form.scheduleMode === 'business_hours' && <div className="grid grid-cols-2 gap-3"><label className="text-[10px] font-bold text-gray-500">Start<input type="time" value={form.businessHoursStart} onChange={setField('businessHoursStart')} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></label><label className="text-[10px] font-bold text-gray-500">End<input type="time" value={form.businessHoursEnd} onChange={setField('businessHoursEnd')} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></label></div>}

          <div className="space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
            <div className="flex justify-between"><span className="text-gray-600">Base price/day</span><span className="font-bold">{money(BASE_PRICE_PER_DAY)}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Base × {form.days} days</span><span className="font-bold">{money(price.original)}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Discount ({DISCOUNT_PERCENT}%)</span><span className="font-bold text-emerald-600">− {money(price.discountAmount)}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">VAT ({VAT_PERCENT}%)</span><span className="font-bold">{money(price.vatAmount)}</span></div>
            <div className="flex justify-between border-t border-gray-200 pt-2"><span className="font-bold">Total</span><span className="text-xl font-extrabold text-[#00A3FF]">{money(price.total)}</span></div>
          </div>
        </section>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <button type="button" onClick={submitDraft} disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A3FF] py-3.5 text-sm font-bold text-white disabled:opacity-50">{saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : 'Continue to Payment'}</button>
      </div>
    </div>
  );
}
