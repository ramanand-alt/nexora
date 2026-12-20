import { useEffect, useRef, useState } from 'react';
import { Search, Loader2, X, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';

export default function JudgeSearchModal({ eventId, businessId, token, onClose }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [invited, setInvited] = useState({});
  const boxRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!q.trim()) return setResults([]);
      setLoading(true);
      try { setResults(await api.searchJudges(q, token, businessId)); } catch (err) { console.error(err); }
      finally { setLoading(false); }
    }, 250);
    return () => clearTimeout(timer);
  }, [q, token, businessId]);

  const invite = async (judge) => {
    try {
      await api.inviteJudge(eventId, judge._id, token);
      setInvited((prev) => ({ ...prev, [judge._id]: true }));
    } catch (err) { alert(err.message); }
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 p-4">
      <div ref={boxRef} className="bg-white rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
          <h3 className="font-bold">Hire Judges</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5">
            <Search size={16} className="text-gray-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company followers..." className="flex-1 bg-transparent text-sm outline-none" />
            {loading && <Loader2 size={14} className="animate-spin" />}
          </div>
          <p className="text-[10px] text-gray-400 mt-2">Only users who follow your company appear here.</p>
        </div>
        <div className="max-h-80 overflow-y-auto px-2 pb-3">
          {q.trim() && !loading && results.length === 0 && <p className="text-xs text-gray-400 text-center py-6">No followers found</p>}
          {results.map((judge) => (
            <div key={judge._id} className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-xl">
              <img src={judge.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(judge.name)}`} alt="" className="w-10 h-10 rounded-full" />
              <div className="flex-1 min-w-0"><p className="text-sm font-bold truncate flex items-center gap-1">{judge.name}<ShieldCheck size={12} className="text-[#00A3FF]" /></p><p className="text-[10px] text-gray-500">{judge.occupation || 'Member'}</p></div>
              <button disabled={invited[judge._id]} onClick={() => invite(judge)} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#00A3FF] disabled:opacity-50">{invited[judge._id] ? 'Invited' : 'Invite'}</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
