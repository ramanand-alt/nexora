import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Briefcase, Calendar, Loader2, RefreshCw, Search, Trash2,
  MapPin, Users, Building2,
} from 'lucide-react';
import API from '../lib/api';

const TABS = [
  { id: 'jobs', label: 'Jobs', type: 'Job', icon: Briefcase },
  { id: 'internships', label: 'Internships', type: 'Internship', icon: Briefcase },
  { id: 'events', label: 'Events', type: '', icon: Calendar },
];

export default function ManageOpportunities() {
  const [params, setParams] = useSearchParams();
  const activeTab = params.get('tab') || 'jobs';
  const tab = TABS.find((item) => item.id === activeTab) || TABS[0];
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (search) qs.set('q', search);
    if (tab.type) qs.set('type', tab.type);
    const query = qs.toString();
    API.get(`/manage/${tab.id === 'events' ? 'events' : 'jobs'}${query ? `?${query}` : ''}`)
      .then((result) => setItems(result.data || []))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [activeTab, status]);

  const removeItem = async (item) => {
    if (!window.confirm(`Permanently delete "${item.title}"?`)) return;
    try {
      await API.delete(`/manage/${tab.id === 'events' ? 'events' : 'jobs'}/${item._id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete');
    }
  };

  const toggleStatus = async (item) => {
    const nextStatus = item.status === 'Open' ? 'Closed' : 'Open';
    try {
      await API.put(`/manage/jobs/${item._id}/status`, { status: nextStatus });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs, Internships &amp; Events</h1>
          <p className="text-sm text-gray-500 mt-1">Manage all opportunities created on the platform.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              placeholder="Search..."
              className="pl-8 pr-3 py-2 rounded-xl text-xs border border-gray-200 bg-white w-44 outline-none"
            />
          </div>
          <button onClick={load} className="p-2 rounded-xl border border-gray-200 bg-white text-gray-500"><RefreshCw size={16} /></button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {TABS.map((item) => (
          <button
            key={item.id}
            onClick={() => { setParams({ tab: item.id }); setStatus(''); setSearch(''); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold ${activeTab === item.id ? 'bg-[#00A3FF] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
          >
            <item.icon size={14} /> {item.label}
          </button>
        ))}
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="ml-auto px-3 py-2 rounded-xl text-xs font-bold bg-white border border-gray-200">
          <option value="">All Status</option>
          {tab.id === 'events' ? (
            <>
              <option value="Draft">Draft</option>
              <option value="PendingReview">Pending Review</option>
              <option value="Published">Published</option>
              <option value="Ongoing">Ongoing</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </>
          ) : (
            <>
              <option value="Open">Open</option>
              <option value="Closed">Closed</option>
            </>
          )}
        </select>
      </div>

      {error && <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">{error}</div>}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="animate-spin text-[#00A3FF]" /></div>
        ) : items.length === 0 ? (
          <p className="py-16 text-center text-sm text-gray-400">No {tab.label.toLowerCase()} found.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {items.map((item) => (
              <div key={item._id} className="p-4 flex items-start gap-3">
                {item.postImageUrl || item.bannerUrl ? (
                  <img src={item.postImageUrl || item.bannerUrl} alt="" className="w-16 h-16 rounded-xl object-cover border border-gray-100 shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                    {tab.id === 'events' ? <Calendar size={22} className="text-gray-400" /> : <Briefcase size={22} className="text-gray-400" />}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-bold text-gray-900 truncate">{item.title}</h2>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <Building2 size={12} /> {item.business?.brandName || item.business?.legalName || 'Unknown business'}
                      </p>
                    </div>
                    <button onClick={() => removeItem(item)} className="p-2 rounded-lg text-red-500 hover:bg-red-50" title="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-bold">
                    {tab.id === 'events' ? (
                      <>
                        <span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-700">{item.eventType}</span>
                        <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-600">{item.status}</span>
                        <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700 flex items-center gap-1"><Users size={10} /> {item.registrationCount || 0} registrations</span>
                      </>
                    ) : (
                      <>
                        <span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-700">{item.type}</span>
                        <button onClick={() => toggleStatus(item)} className={`px-2 py-1 rounded-full ${item.status === 'Open' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {item.status}
                        </button>
                        <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700 flex items-center gap-1"><Users size={10} /> {item.applicationCount || 0} applications</span>
                        {item.location && <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-600 flex items-center gap-1"><MapPin size={10} /> {item.location}</span>}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
