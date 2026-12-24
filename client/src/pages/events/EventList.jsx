import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Search, Zap } from 'lucide-react';
import { api } from '../../lib/api';

export default function EventList() {
  const token = localStorage.getItem('nexora_token');
  const [events, setEvents] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getPublicEvents(q ? { q } : {}, token).then(setEvents).catch(console.error).finally(() => setLoading(false));
  }, [q, token]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold text-gray-900">Discover Events</h1>
        <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 bg-white"><Search size={16} className="text-gray-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="outline-none text-sm w-32 sm:w-48" /></div>
      </div>
      {loading ? <p className="text-center text-sm text-gray-400 py-12">Loading events...</p> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((event) => (
            <Link key={event._id} to={`/events/${event._id}`} className="relative bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg transition">
              {event.promoted && (!event.promotedUntil || new Date(event.promotedUntil) > new Date()) && (
                <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-[#031A4A] px-2 py-1 text-[10px] font-bold text-white">
                  <Zap size={10} /> Promoted
                </span>
              )}
              <div className="h-36 bg-gradient-to-br from-[#031A4A] to-[#00A3FF]">
                {event.bannerUrl && <img src={event.bannerUrl} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="p-4">
                <p className="text-[10px] font-bold uppercase text-[#00A3FF]">{event.eventType}</p>
                <h2 className="font-bold text-gray-900 mt-1 line-clamp-2">{event.title}</h2>
                <p className="mt-3 text-xs text-gray-500 flex items-center gap-1"><CalendarDays size={13} />{new Date(event.eventStart).toLocaleString()}</p>
                {event.fullAddress && <p className="mt-1 text-xs text-gray-500 flex items-center gap-1"><MapPin size={13} />{event.fullAddress}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
      {!loading && events.length === 0 && <p className="text-center text-sm text-gray-400 py-12">No events found.</p>}
    </div>
  );
}
