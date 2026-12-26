import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus } from 'lucide-react';
import { api } from '../lib/api';

const INITIAL_FORM = {
  title: '',
  category: '',
  workType: 'Remote',
  location: '',
  description: '',
  applicationDeadline: '',
  salary: '',
  experience: '',
  stipend: '',
  duration: '',
  requirements: '',
  responsibilities: '',
};
const INPUT_CLASS =
  'w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm';

export default function CreateJob() {
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const [type, setType] = useState('Job');
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const requirements = form.requirements
        ? form.requirements.split(',').map((value) => value.trim()).filter(Boolean)
        : [];
      const responsibilities = form.responsibilities
        ? form.responsibilities.split(',').map((value) => value.trim()).filter(Boolean)
        : [];
      await api.createJob(
        { ...form, type, requirements, responsibilities },
        token
      );
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to post job');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
        <button onClick={() => navigate(-1)} className="p-2 bg-gray-50 rounded-full">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-gray-900">Post a Job / Internship</h1>
      </div>

      <form onSubmit={submit} className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {['Job', 'Internship'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setType(option)}
                className={`py-2.5 rounded-xl text-sm font-bold ${
                  type === option
                    ? 'bg-[#00A3FF] text-white'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          <Field label="Title *">
            <input required value={form.title} onChange={set('title')} className={INPUT_CLASS} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category *">
              <input required value={form.category} onChange={set('category')} className={INPUT_CLASS} />
            </Field>
            <Field label="Work Type *">
              <select value={form.workType} onChange={set('workType')} className={INPUT_CLASS}>
                <option>Remote</option>
                <option>On-site</option>
                <option>Hybrid</option>
              </select>
            </Field>
            <Field label="Location *">
              <input required value={form.location} onChange={set('location')} className={INPUT_CLASS} />
            </Field>
            <Field label="Deadline *">
              <input
                required
                type="date"
                value={form.applicationDeadline}
                onChange={set('applicationDeadline')}
                className={INPUT_CLASS}
              />
            </Field>
          </div>
          <Field label="Description *">
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={set('description')}
              className={`${INPUT_CLASS} resize-none`}
            />
          </Field>

          {type === 'Job' ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Salary"><input value={form.salary} onChange={set('salary')} className={INPUT_CLASS} /></Field>
              <Field label="Experience"><input value={form.experience} onChange={set('experience')} className={INPUT_CLASS} /></Field>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Stipend"><input value={form.stipend} onChange={set('stipend')} className={INPUT_CLASS} /></Field>
              <Field label="Duration"><input value={form.duration} onChange={set('duration')} className={INPUT_CLASS} /></Field>
              <div className="col-span-2">
                <Field label="Requirements (comma-separated)">
                  <input value={form.requirements} onChange={set('requirements')} className={INPUT_CLASS} />
                </Field>
              </div>
              <div className="col-span-2">
                <Field label="Responsibilities (comma-separated)">
                  <input value={form.responsibilities} onChange={set('responsibilities')} className={INPUT_CLASS} />
                </Field>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {saving ? (
            <><Loader2 size={16} className="animate-spin" /> Posting...</>
          ) : (
            <><Plus size={16} /> Post {type}</>
          )}
        </button>
      </form>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-bold text-gray-700 mb-1">{label}</label>
      {children}
    </div>
  );
}
