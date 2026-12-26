import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, MapPin, Clock, Building2, ChevronRight, Briefcase,
  Filter, Calendar, Users, Globe, Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const fadeInUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } };
const staggerContainer = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

const TABS = [
  { id: 'All', label: 'All Openings' },
  { id: 'Job', label: 'Jobs' },
  { id: 'Internship', label: 'Internships' },
  { id: 'Event', label: 'Events' },
];

export default function Work() {
  const navigate = useNavigate();
  const { isGuest } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [jobs, setJobs] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    const fetchAll = async () => {
      try {
        const [jobsData, eventsData] = await Promise.all([
          api.getAllJobs(token).catch(() => []),
          api.getPublicEvents({ status: 'Published' }, token).catch(() => []),
        ]);
        if (cancelled) return;
        setJobs(Array.isArray(jobsData) ? jobsData : []);
        setEvents(Array.isArray(eventsData) ? eventsData : []);
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchAll();
    return () => { cancelled = true; };
  }, [token]);

  const q = searchQuery.trim().toLowerCase();

  const filteredJobs = useMemo(() => jobs.filter((job) => {
    const matchesTab = activeTab === 'All' || activeTab === job.type;
    const haystack = `${job.title || ''} ${job.business?.brandName || ''} ${job.business?.legalName || ''} ${job.postedBy?.name || ''}`.toLowerCase();
    return matchesTab && (!q || haystack.includes(q));
  }), [jobs, activeTab, q]);

  const filteredEvents = useMemo(() => events.filter((ev) => {
    const haystack = `${ev.title || ''} ${ev.eventType || ''} ${ev.business?.brandName || ''} ${ev.postedBy?.name || ''} ${(ev.tags || []).join(' ')}`.toLowerCase();
    return !q || haystack.includes(q);
  }), [events, q]);

  const showJobs = activeTab === 'All' || activeTab === 'Job' || activeTab === 'Internship';
  const showEvents = activeTab === 'All' || activeTab === 'Event';

  // For the "All" tab we want one combined grid. For single tabs, just that type.
  const combined = useMemo(() => {
    if (activeTab === 'All') {
      return [
        ...filteredJobs.map((j) => ({ kind: 'job', item: j })),
        ...filteredEvents.map((e) => ({ kind: 'event', item: e })),
      ];
    }
    if (activeTab === 'Event') {
      return filteredEvents.map((e) => ({ kind: 'event', item: e }));
    }
    return filteredJobs.map((j) => ({ kind: 'job', item: j }));
  }, [activeTab, filteredJobs, filteredEvents]);

  const totalCount = combined.length;

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24 font-sans">

      {/* HEADER */}
      <div className="bg-gradient-to-br from-[#031A4A] via-[#0A1C4F] to-[#0055FF] rounded-b-[40px] pt-12 pb-6 px-5 relative overflow-hidden shadow-lg">
        <div className="max-w-6xl mx-auto relative z-10">
          <h1 className="text-2xl font-bold text-white mb-1">Your Dream Opportunity</h1>

          <div className="relative mt-6">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search size={18} className="text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search by role, company or event..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white text-gray-800 placeholder-gray-400 rounded-2xl pl-11 pr-12 py-3.5 text-sm font-medium outline-none shadow-md focus:ring-2 focus:ring-[#00A3FF]"
            />
            <button className="absolute inset-y-0 right-4 flex items-center" aria-label="Filters">
              <Filter size={18} className="text-[#00A3FF]" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 lg:px-8 -mt-4 relative z-20">
        {isGuest && (
          <div className="mb-4 rounded-2xl bg-gradient-to-r from-[#031A4A] to-[#0055FF] px-4 py-3 text-white flex items-center justify-between gap-3 shadow-lg">
            <p className="text-sm font-medium">Browsing in preview mode.</p>
            <button
              type="button"
              onClick={() => navigate('/login', { state: { from: '/work' } })}
              className="shrink-0 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#031A4A]"
            >
              Log In
            </button>
          </div>
        )}

        {/* TABS */}
        <div className="bg-white rounded-full p-1.5 flex justify-between items-center shadow-sm border border-gray-100 mb-6 max-w-2xl overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 whitespace-nowrap py-2 px-2 rounded-full text-xs font-semibold transition-all ${
                activeTab === tab.id ? 'bg-[#00A3FF] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* LIST */}
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-[#00A3FF] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : totalCount === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-100">
            {activeTab === 'Event' ? (
              <Calendar size={40} className="mx-auto text-gray-300 mb-4" />
            ) : (
              <Briefcase size={40} className="mx-auto text-gray-300 mb-4" />
            )}
            <h3 className="text-lg font-bold text-gray-900">
              {activeTab === 'Event' ? 'No events found' : 'No opportunities found'}
            </h3>
            <p className="text-gray-500 text-sm mt-1">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {combined.map(({ kind, item }) =>
              kind === 'job' ? (
                <JobCard
                  key={`job-${item._id}`}
                  job={item}
                  isGuest={isGuest}
                  navigate={navigate}
                />
              ) : (
                <EventCard
                  key={`ev-${item._id}`}
                  event={item}
                  navigate={navigate}
                />
              )
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}

/* ---------- Job card ---------- */

function JobCard({ job, isGuest, navigate }) {
  return (
    <motion.div
      variants={fadeInUp}
      onClick={() => navigate(`/job/${job._id}`)}
      className="relative bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition flex flex-col cursor-pointer"
    >
      {job.promoted && (!job.promotedUntil || new Date(job.promotedUntil) > new Date()) && (
        <span className="absolute top-3 left-3 z-10 bg-[#031A4A] text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
          <Zap size={10} /> Promoted
        </span>
      )}
      {job.postImageUrl && (
        <div className="h-40 w-full overflow-hidden bg-gray-100">
          <img src={job.postImageUrl} alt={job.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl border border-gray-100 flex items-center justify-center bg-white overflow-hidden shrink-0">
            {job.business?.logoUrl ? (
              <img src={job.business.logoUrl} className="w-full h-full object-cover" alt="" />
            ) : (
              <Building2 size={20} className="text-gray-400" />
            )}
          </div>
          <div>
            <h4 className="text-xs font-bold text-gray-500">
              {job.business?.brandName || job.business?.legalName || job.postedBy?.name || 'Individual'}
            </h4>
            <span className="text-[10px] text-gray-400">
              Posted {new Date(job.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        <h3 className="text-lg font-bold text-gray-900 leading-tight mb-1">{job.title}</h3>
        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded w-max mb-3">
          {job.type} • {job.category}
        </span>

        <p className="text-xs text-gray-600 line-clamp-2 mb-4">{job.description}</p>

        <div className="mt-auto space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <MapPin size={14} className="text-gray-400" /> {job.location} ({job.workType})
          </div>
          {job.applicationDeadline && (
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <Clock size={14} className="text-gray-400" /> Apply by {new Date(job.applicationDeadline).toLocaleDateString()}
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-gray-50 flex items-center justify-between">
          <div className="font-bold text-sm text-gray-900">
            {job.type === 'Job' ? (job.salary || 'Negotiable') : (job.stipend || 'Unpaid')}
          </div>
          <button
            onClick={(event) => {
              event.stopPropagation();
              navigate(
                isGuest ? '/login' : `/job/${job._id}/apply`,
                isGuest ? { state: { from: `/job/${job._id}` } } : undefined
              );
            }}
            className="bg-[#00A3FF] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 transition flex items-center gap-1"
          >
            {isGuest ? 'Log in to Apply' : 'Apply Now'} <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ---------- Event card ---------- */

function EventCard({ event, navigate }) {
  const mode = event.mode || 'Online';
  const start = event.eventStart ? new Date(event.eventStart) : null;

  return (
    <motion.div
      variants={fadeInUp}
      onClick={() => navigate(`/events/${event._id}`)}
      className="relative bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition flex flex-col cursor-pointer"
    >
      {event.promoted && (!event.promotedUntil || new Date(event.promotedUntil) > new Date()) && (
        <span className="absolute top-3 left-3 z-10 bg-[#031A4A] text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
          <Zap size={10} /> Promoted
        </span>
      )}
      {event.bannerUrl ? (
        <div className="h-40 w-full overflow-hidden bg-gray-100">
          <img src={event.bannerUrl} alt={event.title} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="h-40 w-full bg-gradient-to-br from-[#00A3FF] to-[#0055FF]" />
      )}

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl border border-gray-100 flex items-center justify-center bg-white overflow-hidden shrink-0">
            {event.business?.logoUrl ? (
              <img src={event.business.logoUrl} className="w-full h-full object-cover" alt="" />
            ) : (
              <Calendar size={20} className="text-gray-400" />
            )}
          </div>
          <div>
            <h4 className="text-xs font-bold text-gray-500">
              {event.business?.brandName || event.postedBy?.name || 'Organizer'}
            </h4>
            <span className="text-[10px] text-gray-400">
              {start ? start.toLocaleDateString() : 'Date TBA'}
            </span>
          </div>
        </div>

        <h3 className="text-lg font-bold text-gray-900 leading-tight mb-1">{event.title}</h3>
        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded w-max mb-3">
          {event.eventType || 'Event'}
        </span>

        <p className="text-xs text-gray-600 line-clamp-2 mb-4">{event.description}</p>

        <div className="mt-auto space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Clock size={14} className="text-gray-400" />
            {start ? start.toLocaleString() : 'Date TBA'}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Globe size={14} className="text-gray-400" /> {mode}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-gray-50 flex items-center justify-between">
          <div className="font-bold text-sm text-gray-900">
            {event.isFree ? 'Free' : 'Paid'}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/events/${event._id}`);
            }}
            className="bg-[#00A3FF] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 transition flex items-center gap-1"
          >
            View Event <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}