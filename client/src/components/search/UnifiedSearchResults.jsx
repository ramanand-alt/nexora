import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Loader2, Users, Building2, Calendar } from 'lucide-react';
import { api } from '../../lib/api';
import { profileUrl } from '../../lib/profileUrl';

export default function UnifiedSearchResults({ initialQuery = '' }) {
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const [q, setQ] = useState(initialQuery);
  const [results, setResults] = useState({ users: [], companies: [], events: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!q.trim()) return setResults({ users: [], companies: [], events: [] });
      setLoading(true);
      try { setResults(await api.unifiedSearch(q, token)); } catch (err) { console.error(err); }
      finally { setLoading(false); }
    }, 250);
    return () => clearTimeout(timer);
  }, [q, token]);

  const total = results.users.length + results.companies.length + results.events.length;
  return (
    <div>
      <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5 mb-4">
        <Search size={16} className="text-gray-400 shrink-0" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people, companies, events…" className="flex-1 bg-transparent text-sm outline-none" />
        {loading && <Loader2 size={14} className="animate-spin text-gray-400" />}
      </div>
      {/* {!q.trim() && <p className="text-xs text-gray-400 text-center py-8">Search across people, companies and events.</p>} */}
      {q.trim() && !loading && total === 0 && <p className="text-xs text-gray-400 text-center py-8">No results found.</p>}
      {results.users.length > 0 && <Section title="People" icon={Users}>{results.users.map((user) => <button key={user._id} onClick={() => navigate(profileUrl(user))} className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 text-left"><img src={user.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.name)}`} alt="" className="w-10 h-10 rounded-full" /><div className="min-w-0"><p className="text-sm font-bold truncate">{user.name}</p><p className="text-[10px] text-gray-500 truncate">{user.occupation || 'Member'}</p></div></button>)}</Section>}
      {results.companies.length > 0 && <Section title="Companies" icon={Building2}>{results.companies.map((company) => <button key={company._id} onClick={() => navigate(`/company/${company._id}`)} className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 text-left"><img src={company.logoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(company.brandName)}`} alt="" className="w-10 h-10 rounded-xl" /><div className="min-w-0"><p className="text-sm font-bold truncate">{company.brandName}</p><p className="text-[10px] text-gray-500 truncate">{company.businessCategory || 'Company'} • {company.followers?.length || 0} followers</p></div></button>)}</Section>}
      {results.events.length > 0 && <Section title="Events" icon={Calendar}>{results.events.map((event) => <button key={event._id} onClick={() => navigate(`/events/${event._id}`)} className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 text-left"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00A3FF] to-[#0055FF] overflow-hidden">{event.bannerUrl && <img src={event.bannerUrl} alt="" className="w-full h-full object-cover" />}</div><div className="min-w-0"><p className="text-sm font-bold truncate">{event.title}</p><p className="text-[10px] text-gray-500 truncate">{event.eventType} • {new Date(event.eventStart).toLocaleDateString()}</p></div></button>)}</Section>}
    </div>
  );
}

function Section({ title, icon: Icon, children }) {
  return <div className="mb-4"><div className="flex items-center gap-1.5 mb-1.5 px-1"><Icon size={13} className="text-[#00A3FF]" /><h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">{title}</h3></div><div className="space-y-0.5">{children}</div></div>;
}
