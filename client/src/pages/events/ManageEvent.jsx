import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Users, Gavel, Award, Trophy, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import JudgeSearchModal from '../../components/events/JudgeSearchModal';
import ScorePanel from '../../components/events/ScorePanel';

const tabs = [
  ['overview', 'Overview', Trophy],
  ['registrations', 'Registrations', Users],
  ['judges', 'Judges', Gavel],
  ['scoring', 'Scoring', Award],
  ['results', 'Results', Trophy],
];

export default function ManageEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const [tab, setTab] = useState('overview');
  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [showJudgeModal, setShowJudgeModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [eventData, registrationData] = await Promise.all([
        api.getEvent(id, token),
        api.getEventRegistrations(id, token).catch(() => []),
      ]);
      setEvent(eventData);
      setRegistrations(registrationData || []);
    } catch (err) { alert(err.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [id]);

  const updateRegistration = async (regId, status) => {
    try { await api.updateRegistrationStatus(id, regId, status, token); load(); } catch (err) { alert(err.message); }
  };
  const publishResults = async () => {
    if (!window.confirm('Publish results?')) return;
    try { await api.publishResults(id, token); load(); } catch (err) { alert(err.message); }
  };

  if (loading) return <div className="p-8 text-center text-sm text-gray-400">Loading...</div>;
  if (!event) return <div className="p-8 text-center text-sm text-gray-400">Event not found</div>;

  return (
    <div className="max-w-4xl mx-auto p-4 py-8">
      <div className="flex items-center justify-between mb-4"><div><h1 className="text-xl font-bold">{event.title}</h1><p className="text-xs text-gray-500">{event.eventType} • {event.status}</p></div><button onClick={() => navigate(`/events/${id}`)} className="text-xs font-bold text-[#00A3FF]">View public page</button></div>
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-4 overflow-x-auto">{tabs.map(([idValue, label, Icon]) => <button key={idValue} onClick={() => setTab(idValue)} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${tab === idValue ? 'bg-white text-[#00A3FF] shadow' : 'text-gray-600'}`}><Icon size={14} />{label}</button>)}</div>
      {tab === 'overview' && <div className="bg-white rounded-2xl p-5 border border-gray-100 space-y-2 text-sm"><p><b>Mode:</b> {event.mode}</p><p><b>Start:</b> {new Date(event.eventStart).toLocaleString()}</p><p><b>End:</b> {new Date(event.eventEnd).toLocaleString()}</p><p><b>Registration:</b> {event.registrationMode}</p></div>}
      {tab === 'registrations' && <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100">{registrations.length ? registrations.map((registration) => <div key={registration._id} className="flex items-center gap-3 p-3"><div className="flex-1"><p className="text-sm font-bold">{registration.user?.name}</p><p className="text-[10px] text-gray-500">{registration.status}</p></div>{registration.status === 'Pending' && <div className="flex gap-1"><button onClick={() => updateRegistration(registration._id, 'Approved')} className="px-2 py-1 rounded text-[10px] font-bold bg-green-50 text-green-700">Approve</button><button onClick={() => updateRegistration(registration._id, 'Rejected')} className="px-2 py-1 rounded text-[10px] font-bold bg-red-50 text-red-700">Reject</button></div>}</div>) : <p className="p-6 text-center text-xs text-gray-400">No registrations yet</p>}</div>}
      {tab === 'judges' && <div className="bg-white rounded-2xl p-5 border border-gray-100"><div className="flex items-center justify-between mb-3"><h3 className="text-sm font-bold">Judges</h3><button onClick={() => setShowJudgeModal(true)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#00A3FF]"><Plus size={14} />Hire Judges</button></div>{event.judges?.length ? event.judges.map((judge) => <div key={judge.user?._id || judge.user} className="flex items-center justify-between py-2 border-b border-gray-50"><p className="text-sm font-semibold">{judge.user?.name || 'User'}</p><span className="text-[10px] font-bold">{judge.status}</span></div>) : <p className="text-xs text-gray-400">No judges invited yet.</p>}</div>}
      {tab === 'scoring' && <ScorePanel eventId={id} token={token} registrations={registrations} judges={event.judges} />}
      {tab === 'results' && <div className="bg-white rounded-2xl p-5 border border-gray-100">{!event.resultsPublished ? <button onClick={publishResults} className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#00A3FF]">Publish Results</button> : <ResultsTable eventId={id} token={token} />}</div>}
      {showJudgeModal && <JudgeSearchModal eventId={id} businessId={event.business?._id} token={token} onClose={() => setShowJudgeModal(false)} />}
    </div>
  );
}

function ResultsTable({ eventId, token }) {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.getResults(eventId, token).then((data) => setRows(data.results || [])).catch(console.error); }, [eventId, token]);
  return <div className="divide-y divide-gray-100">{rows.map((row, index) => <div key={index} className="flex items-center gap-3 py-2"><span className="w-6 text-sm font-bold text-gray-500">#{index + 1}</span><p className="flex-1 text-sm font-semibold">{row._id?.name || 'Participant'}</p><span className="text-sm font-bold text-[#00A3FF]">{Number(row.total).toFixed(1)}</span></div>)}</div>;
}
