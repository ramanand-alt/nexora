import { useEffect, useState } from 'react';
import { Loader2, Mail, MapPin, Phone } from 'lucide-react';
import { api } from '../../lib/api';

export default function PortfolioContact({ slug }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => {
    let cancelled = false;
    api.getPublicPortfolio(slug)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) console.error('Failed to load portfolio:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;
  if (!data) return <p className="text-center py-20 text-gray-400">Portfolio not found</p>;
  const { portfolio, user } = data;
  const accent = portfolio.accentColor || '#00A3FF';
  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setStatus('');
    try {
      const result = await api.submitPortfolioContact(slug, form);
      setStatus(result.message);
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      setStatus(err.message || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-black mb-8">Contact</h1>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="rounded-2xl p-5 bg-white/5 border border-white/10">
            {(portfolio.contactEmail || user.email) && <p className="text-sm text-gray-300 flex gap-2"><Mail size={16} /> {portfolio.contactEmail || user.email}</p>}
            {portfolio.contactPhone && <p className="text-sm text-gray-300 flex gap-2 mt-3"><Phone size={16} /> {portfolio.contactPhone}</p>}
            {portfolio.contactAddress && <p className="text-sm text-gray-300 flex gap-2 mt-3"><MapPin size={16} /> {portfolio.contactAddress}</p>}
          </div>
          {portfolio.googleMapsEmbedUrl && (
            <iframe title="Map" src={portfolio.googleMapsEmbedUrl} className="w-full h-64 rounded-2xl border-0" loading="lazy" />
          )}
        </div>
        <form onSubmit={submit} className="rounded-2xl p-5 bg-white/5 border border-white/10 space-y-3">
          <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" className="w-full rounded-xl px-3 py-2.5 text-sm text-gray-900" />
          <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email" className="w-full rounded-xl px-3 py-2.5 text-sm text-gray-900" />
          <textarea required minLength={10} maxLength={3000} rows={5} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Message" className="w-full rounded-xl px-3 py-2.5 text-sm text-gray-900 resize-none" />
          <button disabled={sending} className="w-full py-3 rounded-xl text-sm font-bold text-white" style={{ background: accent }}>{sending ? 'Sending...' : 'Send Message'}</button>
          {status && <p className="text-xs text-gray-400">{status}</p>}
        </form>
      </div>
    </div>
  );
}
