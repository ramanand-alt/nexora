import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, CalendarDays, Image as ImageIcon, Loader2, Upload } from 'lucide-react';
import { api, uploadImage } from '../../lib/api';
import ImageCropperModal from './ImageCropperModal';

const eventTypes = ['Hackathon', 'Exhibition', 'Seminar', 'Workshop', 'Conference', 'Competition', 'Webinar', 'Meetup', 'Festival', 'Other'];

const initialData = {
  eventType: 'Hackathon',
  title: '',
  description: '',
  bannerUrl: '',
  category: '',
  tags: '',
  registrationStart: '',
  registrationDeadline: '',
  eventStart: '',
  eventEnd: '',
  timeZone: 'Asia/Kathmandu',
  mode: 'Online',
  venueName: '',
  fullAddress: '',
  googleMapsLocation: '',
  meetingPlatform: '',
  meetingLink: '',
  registrationMode: 'Open',
  participationType: 'Individual',
  maxParticipants: '',
  minAge: '',
  eligibilityCriteria: '',
  registrationFormFields: [],
  requiredDocuments: [],
  isFree: true,
  ticketTypes: [],
  typeSpecific: {},
  contactPerson: '',
  contactEmail: '',
  phoneNumber: '',
  termsAndConditions: '',
  cancellationPolicy: '',
};

export default function EventCreateWizard({ businessId, onClose, onCreated }) {
  const token = localStorage.getItem('nexora_token');
  const [step, setStep] = useState(0);
  const [data, setData] = useState(initialData);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [cropSrc, setCropSrc] = useState(null);
  const [bannerUploading, setBannerUploading] = useState(false);
  const [configErrors, setConfigErrors] = useState({});

  const set = (key, value) => setData((prev) => ({ ...prev, [key]: value }));
  useEffect(() => {
    if (!cropSrc) return undefined;
    return () => URL.revokeObjectURL(cropSrc);
  }, [cropSrc]);

  const updateJsonArray = (key, value) => {
    set(`${key}Text`, value);
    if (!value.trim()) {
      set(key, []);
      setConfigErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
      return;
    }
    try {
      const parsed = JSON.parse(value);
      if (!Array.isArray(parsed)) throw new Error('Value must be a JSON array');
      set(key, parsed);
      setConfigErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    } catch {
      setConfigErrors((previous) => ({ ...previous, [key]: 'Enter a valid JSON array.' }));
    }
  };

  const handleBannerFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Banner images must be under 10 MB.');
      return;
    }
    setError('');
    setCropSrc(URL.createObjectURL(file));
  };

  const handleCropConfirm = async (file) => {
    setBannerUploading(true);
    try {
      const bannerUrl = await uploadImage(file, token, 'nexora_events');
      set('bannerUrl', bannerUrl);
      setCropSrc(null);
    } catch (err) {
      setError(err.message || 'Banner upload failed.');
      throw err;
    } finally {
      setBannerUploading(false);
    }
  };

  const submit = async (status = 'Draft') => {
    if (Object.keys(configErrors).length) {
      setError('Fix the invalid registration form or document configuration before continuing.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...data,
        tags: data.tags ? data.tags.split(',').map((tag) => tag.trim()).filter(Boolean) : [],
        maxParticipants: data.maxParticipants ? Number(data.maxParticipants) : undefined,
        minAge: data.minAge ? Number(data.minAge) : undefined,
        businessId,
        status,
      };
      const event = await api.createEvent(payload, token);
      onCreated?.(event);
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass = 'w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#00A3FF]';
  const steps = [
    <div key="type" className="space-y-3">
      <label className="text-sm font-bold">Event type</label>
      <select className={inputClass} value={data.eventType} onChange={(e) => set('eventType', e.target.value)}>
        {eventTypes.map((type) => <option key={type}>{type}</option>)}
      </select>
    </div>,
    <div key="basic" className="space-y-3">
      <input className={inputClass} placeholder="Event title" value={data.title} onChange={(e) => set('title', e.target.value)} />
      <textarea className={`${inputClass} min-h-28`} placeholder="Description" value={data.description} onChange={(e) => set('description', e.target.value)} />
      <div>
        <span className="mb-1.5 block text-xs font-bold text-gray-600">Event banner</span>
        {data.bannerUrl ? (
          <div className="relative">
            <img src={data.bannerUrl} alt="Event banner preview" className="h-40 w-full rounded-xl border border-gray-200 object-cover" />
            <label className="absolute bottom-2 right-2 flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white/90 px-3 py-1.5 text-xs font-bold">
              <Upload size={12} /> Change
              <input type="file" accept="image/*" className="hidden" onChange={handleBannerFile} disabled={bannerUploading} />
            </label>
          </div>
        ) : (
          <label className="flex h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 hover:bg-gray-50">
            {bannerUploading ? (
              <Loader2 className="mb-1 animate-spin text-[#00A3FF]" size={24} />
            ) : (
              <>
                <ImageIcon className="mb-1 text-gray-400" size={24} />
                <span className="text-xs font-bold text-gray-600">Upload banner image</span>
                <span className="text-[10px] text-gray-400">JPG/PNG, up to 10 MB</span>
              </>
            )}
            <input type="file" accept="image/*" className="hidden" onChange={handleBannerFile} disabled={bannerUploading} />
          </label>
        )}
      </div>
      <input className={inputClass} placeholder="Category" value={data.category} onChange={(e) => set('category', e.target.value)} />
      <input className={inputClass} placeholder="Tags (comma separated)" value={data.tags} onChange={(e) => set('tags', e.target.value)} />
    </div>,
    <div key="dates" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {[
        ['registrationStart', 'Registration opens'],
        ['registrationDeadline', 'Registration deadline'],
        ['eventStart', 'Event starts'],
        ['eventEnd', 'Event ends'],
      ].map(([key, label]) => (
        <label key={key} className="text-xs font-bold text-gray-600">{label}
          <input type="datetime-local" className={`${inputClass} mt-1`} value={data[key]} onChange={(e) => set(key, e.target.value)} />
        </label>
      ))}
      <input className={inputClass} placeholder="Time zone" value={data.timeZone} onChange={(e) => set('timeZone', e.target.value)} />
    </div>,
    <div key="mode" className="space-y-3">
      <select className={inputClass} value={data.mode} onChange={(e) => set('mode', e.target.value)}>
        <option>Online</option><option>Offline</option><option>Hybrid</option>
      </select>
      {data.mode !== 'Online' && <>
        <input className={inputClass} placeholder="Venue name" value={data.venueName} onChange={(e) => set('venueName', e.target.value)} />
        <input className={inputClass} placeholder="Full address" value={data.fullAddress} onChange={(e) => set('fullAddress', e.target.value)} />
      </>}
      {data.mode !== 'Offline' && <>
        <input className={inputClass} placeholder="Meeting platform" value={data.meetingPlatform} onChange={(e) => set('meetingPlatform', e.target.value)} />
        <input className={inputClass} placeholder="Meeting link" value={data.meetingLink} onChange={(e) => set('meetingLink', e.target.value)} />
      </>}
    </div>,
    <div key="registration" className="space-y-3">
      <select className={inputClass} value={data.registrationMode} onChange={(e) => set('registrationMode', e.target.value)}>
        <option>Open</option><option>Approval</option>
      </select>
      <select className={inputClass} value={data.participationType} onChange={(e) => set('participationType', e.target.value)}>
        <option>Individual</option><option>Team</option>
      </select>
      <input type="number" className={inputClass} placeholder="Maximum participants" value={data.maxParticipants} onChange={(e) => set('maxParticipants', e.target.value)} />
      <input type="number" className={inputClass} placeholder="Minimum age" value={data.minAge} onChange={(e) => set('minAge', e.target.value)} />
      <textarea className={`${inputClass} min-h-24`} placeholder="Eligibility criteria" value={data.eligibilityCriteria} onChange={(e) => set('eligibilityCriteria', e.target.value)} />
    </div>,
    <div key="tickets" className="space-y-3">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.isFree} onChange={(e) => set('isFree', e.target.checked)} /> Free event</label>
      {!data.isFree && <textarea className={`${inputClass} min-h-28`} placeholder='Ticket types JSON: [{"name":"General","price":500,"quantity":100}]' value={data.ticketTypesText || ''} onChange={(e) => {
        set('ticketTypesText', e.target.value);
        try { set('ticketTypes', JSON.parse(e.target.value)); } catch { set('ticketTypes', []); }
      }} />}
    </div>,
    <div key="specific" className="space-y-3">
      <p className="text-sm text-gray-500">Add event-type settings as JSON.</p>
      <textarea className={`${inputClass} min-h-36`} placeholder='{"prizePool":"100000","theme":"AI"}' value={data.typeSpecificText || ''} onChange={(e) => {
        set('typeSpecificText', e.target.value);
        try { set('typeSpecific', JSON.parse(e.target.value)); } catch { set('typeSpecific', {}); }
      }} />
    </div>,
    <div key="documents" className="space-y-3">
      <label className="block text-xs font-bold text-gray-600">
        Registration form fields (JSON)
        <textarea
          className={`${inputClass} min-h-28 mt-1 font-normal`}
          placeholder='[{"label":"Portfolio URL","type":"url","required":true},{"label":"Experience","type":"select","options":["Beginner","Advanced"],"required":true}]'
          value={data.registrationFormFieldsText || ''}
          onChange={(event) => updateJsonArray('registrationFormFields', event.target.value)}
        />
        {configErrors.registrationFormFields && (
          <span className="mt-1 block text-red-600">{configErrors.registrationFormFields}</span>
        )}
      </label>
      <label className="block text-xs font-bold text-gray-600">
        Required documents (JSON)
        <textarea
          className={`${inputClass} min-h-28 mt-1 font-normal`}
          placeholder='[{"label":"Portfolio","required":true}]'
          value={data.requiredDocumentsText || ''}
          onChange={(event) => updateJsonArray('requiredDocuments', event.target.value)}
        />
        {configErrors.requiredDocuments && (
          <span className="mt-1 block text-red-600">{configErrors.requiredDocuments}</span>
        )}
      </label>
    </div>,
    <div key="contact" className="space-y-3">
      <input className={inputClass} placeholder="Contact person" value={data.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />
      <input className={inputClass} type="email" placeholder="Contact email" value={data.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
      <input className={inputClass} placeholder="Phone number" value={data.phoneNumber} onChange={(e) => set('phoneNumber', e.target.value)} />
    </div>,
    <div key="review" className="space-y-3">
      <textarea className={`${inputClass} min-h-24`} placeholder="Terms and conditions" value={data.termsAndConditions} onChange={(e) => set('termsAndConditions', e.target.value)} />
      <textarea className={`${inputClass} min-h-24`} placeholder="Cancellation policy" value={data.cancellationPolicy} onChange={(e) => set('cancellationPolicy', e.target.value)} />
    </div>,
  ];

  return (
    <div className="fixed inset-0 z-[300] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div><p className="text-xs text-gray-400">Step {step + 1} of 10</p><h2 className="font-bold text-gray-900 flex items-center gap-2"><CalendarDays size={18} className="text-[#00A3FF]" /> Create Event</h2></div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{error && <p className="mb-3 text-sm text-red-600">{error}</p>}{steps[step]}</div>
        <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between gap-2">
          <button disabled={step === 0} onClick={() => setStep((value) => value - 1)} className="px-3 py-2 rounded-xl text-sm font-bold text-gray-600 disabled:opacity-30 flex items-center gap-1"><ChevronLeft size={16} /> Back</button>
          {step < 9 ? (
            <button onClick={() => setStep((value) => value + 1)} className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#00A3FF] flex items-center gap-1">Next <ChevronRight size={16} /></button>
          ) : (
            <div className="flex gap-2">
              <button disabled={saving} onClick={() => submit('Draft')} className="px-3 py-2 rounded-xl text-sm font-bold border border-gray-200">Save draft</button>
              <button disabled={saving} onClick={() => submit('Published')} className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50">{saving ? 'Publishing...' : 'Publish'}</button>
            </div>
          )}
        </div>
      </div>
      {cropSrc && (
        <ImageCropperModal
          imageSrc={cropSrc}
          onCancel={() => setCropSrc(null)}
          onConfirm={handleCropConfirm}
        />
      )}
    </div>
  );
}
