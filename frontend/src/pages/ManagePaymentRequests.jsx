import { useEffect, useState } from 'react';
import {
  CheckCircle2, ExternalLink, FileText, Loader2, Receipt,
  RefreshCw, Search, XCircle,
} from 'lucide-react';
import API from '../lib/api';

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'under_review', label: 'Under Review' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
];

const STATUS_COLORS = {
  pending: 'bg-gray-100 text-gray-600',
  under_review: 'bg-amber-50 text-amber-700',
  approved: 'bg-green-50 text-green-700',
  rejected: 'bg-red-50 text-red-700',
};

export default function ManagePaymentRequests() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('under_review');
  const [selected, setSelected] = useState(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('');
  const [purpose, setPurpose] = useState('');

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (method) params.set('method', method);
    if (purpose) params.set('purpose', purpose);
    const query = params.toString();
    API.get(`/manage/payment-requests${query ? `?${query}` : ''}`)
      .then((result) => setItems(result.data || []))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, method, purpose]);

  const openItem = async (id) => {
    try {
      const result = await API.get(`/manage/payment-requests/${id}`);
      setSelected(result.data);
      setTransactionRef(result.data.transactionRef || '');
      setReviewNote(result.data.reviewNote || '');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to load');
    }
  };

  const approve = async () => {
    if (!transactionRef.trim()) return;
    setSaving(true);
    try {
      await API.put(`/manage/payment-requests/${selected._id}/approve`, {
        transactionRef: transactionRef.trim(),
        reviewNote: reviewNote.trim(),
      });
      setSelected(null);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to approve');
    } finally {
      setSaving(false);
    }
  };

  const reject = async () => {
    if (!window.confirm('Reject this payment request?')) return;
    setSaving(true);
    try {
      await API.put(`/manage/payment-requests/${selected._id}/reject`, {
        reviewNote: reviewNote.trim(),
      });
      setSelected(null);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reject');
    } finally {
      setSaving(false);
    }
  };

  const filteredItems = items.filter((item) => {
    if (!search) return true;
    const query = search.toLowerCase();
    return (item.user?.name || '').toLowerCase().includes(query)
      || (item.user?.email || '').toLowerCase().includes(query);
  });
  const summary = {
    total: items.length,
    approved: items.filter((item) => item.status === 'approved').length,
    underReview: items.filter((item) => item.status === 'under_review').length,
    revenue: items
      .filter((item) => item.status === 'approved')
      .reduce((sum, item) => sum + (item.amount || 0), 0),
  };
  const methodColors = {
    qr: 'bg-blue-50 text-blue-700',
    khalti: 'bg-purple-50 text-purple-700',
    riseup_pay: 'bg-amber-50 text-amber-700',
  };

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Receipt className="text-[#00A3FF]" /> Payment Requests
          </h1>
          <p className="text-sm text-gray-500 mt-1">Review QR and bank-transfer payments.</p>
        </div>
        <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-gray-200">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search user..." className="pl-8 pr-3 py-1.5 rounded-lg text-xs bg-gray-50 w-40 outline-none" />
          </div>
          <button onClick={load} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500"><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="flex gap-2 mb-3 shrink-0 flex-wrap">
        {STATUS_TABS.map((tab) => (
          <button key={tab.id} onClick={() => setStatus(tab.id)} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${status === tab.id ? 'bg-[#00A3FF] text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
            {tab.label}
          </button>
        ))}
        <span className="w-px h-6 bg-gray-200 self-center" />
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-gray-200 text-gray-700">
          <option value="">All Methods</option>
          <option value="qr">QR</option>
          <option value="khalti">Khalti</option>
          <option value="riseup_pay">Riseup Pay</option>
        </select>
        <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-gray-200 text-gray-700">
          <option value="">All Purposes</option>
          <option value="plan">Plan</option>
          <option value="promotion">Promotion</option>
          <option value="boost">Boost</option>
        </select>
      </div>

      {error && <div className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl mb-3 text-sm">{error}</div>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4 shrink-0">
        <div className="bg-white rounded-xl border border-gray-100 p-3"><p className="text-[10px] font-bold text-gray-400 uppercase">Total</p><p className="text-2xl font-extrabold">{summary.total}</p></div>
        <div className="bg-white rounded-xl border border-gray-100 p-3"><p className="text-[10px] font-bold text-gray-400 uppercase">Approved</p><p className="text-2xl font-extrabold text-green-600">{summary.approved}</p></div>
        <div className="bg-white rounded-xl border border-gray-100 p-3"><p className="text-[10px] font-bold text-gray-400 uppercase">Under Review</p><p className="text-2xl font-extrabold text-amber-600">{summary.underReview}</p></div>
        <div className="bg-white rounded-xl border border-gray-100 p-3"><p className="text-[10px] font-bold text-gray-400 uppercase">Revenue</p><p className="text-xl font-extrabold text-[#00A3FF]">NPR {summary.revenue.toLocaleString()}</p></div>
      </div>

      <div className="flex-1 flex gap-4 min-h-0">
        <div className={`flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col ${selected ? 'hidden lg:flex' : 'flex'}`}>
          <div className="overflow-y-auto flex-1 p-2">
            {loading ? (
              <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[#00A3FF]" /></div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-20 text-gray-400 text-sm">No payment requests.</div>
            ) : filteredItems.map((pr) => (
              <button key={pr._id} onClick={() => openItem(pr._id)} className={`w-full text-left p-3 rounded-xl flex gap-3 ${selected?._id === pr._id ? 'bg-blue-50 border border-blue-100' : 'hover:bg-gray-50 border border-transparent'}`}>
                <img src={pr.user?.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(pr.user?.name || 'U')}`} alt="" className="w-10 h-10 rounded-full border shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2"><p className="text-sm font-bold truncate">{pr.user?.name || 'User'}</p><span className="text-[10px] text-gray-400">{new Date(pr.createdAt).toLocaleDateString()}</span></div>
                  <p className="text-xs text-gray-500 truncate">{pr.purpose === 'plan' ? `Plan: ${pr.planKey} (${pr.billing})` : pr.purpose} · NPR {pr.amount}</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${STATUS_COLORS[pr.status]}`}>{pr.status.replace('_', ' ')}</span>
                  <span className={`ml-1 inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${methodColors[pr.method] || 'bg-gray-100 text-gray-600'}`}>{pr.method.replace('_', ' ')}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {selected ? (
          <div className="w-full lg:w-[480px] bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden shrink-0">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase">Payment Request</p>
                <h2 className="text-lg font-bold">{selected.purpose === 'plan' ? `Plan: ${selected.planKey}` : selected.purpose}</h2>
                <p className="text-sm text-gray-500">{selected.user?.name} · {selected.user?.email}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-1.5 h-fit bg-white border border-gray-200 rounded-lg"><XCircle size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-[10px] font-bold text-gray-400 uppercase">Amount</p><p className="text-lg font-bold text-[#00A3FF]">NPR {selected.amount}</p></div>
                <div><p className="text-[10px] font-bold text-gray-400 uppercase">Method</p><p className="font-bold capitalize">{selected.method}</p></div>
              </div>
              {selected.receiptUrl && (
                <a href={selected.receiptUrl} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden border border-gray-200">
                  {selected.receiptType === 'pdf'
                    ? <div className="p-6 flex items-center gap-3 bg-gray-50"><FileText size={32} className="text-gray-400" /><div><p className="text-sm font-bold">PDF Receipt</p><p className="text-xs text-gray-500">Open receipt <ExternalLink size={12} className="inline" /></p></div></div>
                    : <img src={selected.receiptUrl} alt="Receipt" className="w-full max-h-72 object-contain" />}
                </a>
              )}
              {selected.userNote && <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">{selected.userNote}</p>}
              {['pending', 'under_review'].includes(selected.status) && (
                <>
                  <div>
                    <label className="block text-xs font-bold mb-1">Transaction Reference Code <span className="text-red-500">*</span></label>
                    <input value={transactionRef} onChange={(e) => setTransactionRef(e.target.value)} placeholder="Enter transaction reference" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Review Note</label>
                    <textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value.slice(0, 500))} rows={2} maxLength={500} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm resize-none" />
                  </div>
                </>
              )}
              {selected.status === 'approved' && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                  <p className="text-sm font-bold text-green-800">Approved</p>
                  <p className="text-sm text-green-900">Reference: {selected.transactionRef}</p>
                </div>
              )}
            </div>
            {['pending', 'under_review'].includes(selected.status) && (
              <div className="p-4 border-t border-gray-100 flex gap-2">
                <button onClick={reject} disabled={saving} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-red-600 bg-red-50 disabled:opacity-50">Reject</button>
                <button onClick={approve} disabled={saving || !transactionRef.trim()} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-green-600 disabled:opacity-40 flex items-center justify-center gap-2">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />} Approve Payment
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="hidden lg:flex w-[480px] bg-white rounded-2xl border border-gray-100 items-center justify-center text-gray-400">
            <div className="text-center"><Receipt size={48} className="mx-auto mb-3 text-gray-200" /><p className="text-sm font-bold">Select a payment request</p></div>
          </div>
        )}
      </div>
    </div>
  );
}
