import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Building2, MapPin, Users, Globe, Mail, Phone,
  Calendar, ExternalLink, CheckCircle2, Share2,
  BriefcaseBusiness, Clock, Layers, Briefcase, Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import PostCard from '../components/PostCard';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'about', label: 'About' },
  { id: 'opportunities', label: 'Opportunities' },
  { id: 'posts', label: 'Posts' },
];

export default function CompanyProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = localStorage.getItem('nexora_token');

  const [data, setData] = useState(null);
  const [posts, setPosts] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('about');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.getBusinessProfile(id, token)
      .then((res) => {
        if (cancelled) return;
        if (res && res.business) {
          setData(res);
        } else if (res) {
          setData({ business: res, events: [], isFollowing: Boolean(res.isFollowing) });
        }
      })
      .catch((err) => { if (!cancelled) setError(err.message || 'Failed to load'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, token]);

  useEffect(() => {
    if (!id) return;
    api.getBusinessPosts(id, token)
      .then((result) => setPosts(Array.isArray(result) ? result : []))
      .catch(() => setPosts([]));
  }, [id, token]);

  useEffect(() => {
    if (!id) return;
    api.getBusinessJobs(id, token)
      .then((result) => setJobs(Array.isArray(result) ? result : []))
      .catch(() => setJobs([]));
  }, [id, token]);

  const business = data?.business;
  const events = data?.events || [];
  const isFollowing = Boolean(data?.isFollowing || business?.isFollowing);

  const toggleFollow = async () => {
    if (!token) return navigate('/login', { state: { from: `/company/${id}` } });
    try {
      const result = await api.toggleBusinessFollow(id, token);
      setData((current) => ({ ...current, isFollowing: result.isFollowing }));
    } catch (err) {
      alert(err.message || 'Failed to follow');
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/company/${id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: business?.brandName || 'Company', url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch { /* ignore */ }
  };

  const followerCount = useMemo(() => {
    const f = business?.followers;
    return Array.isArray(f) ? f.length : (typeof f === 'number' ? f : 0);
  }, [business]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FE]">
        <div className="max-w-4xl mx-auto p-4 py-6 space-y-4">
          <div className="h-40 rounded-3xl bg-gray-200 animate-pulse" />
          <div className="h-24 rounded-2xl bg-gray-100 animate-pulse" />
          <div className="h-40 rounded-2xl bg-gray-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center max-w-sm w-full">
          <Building2 size={40} className="mx-auto text-gray-300 mb-3" />
          <h2 className="text-base font-bold text-gray-900">Company not found</h2>
          <p className="text-xs text-gray-500 mt-1">{error || 'This company may have been removed.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#00A3FF]"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  const displayName = business.brandName || business.legalName || 'Company';
  const logo = business.logoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}`;

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      {/* BANNER */}
      <div className="relative w-full h-40 sm:h-56 lg:h-64 bg-gradient-to-br from-[#031A4A] via-[#0A1C4F] to-[#003B99] overflow-hidden">
        {business.bannerUrl && (
          <img
            src={business.bannerUrl}
            alt="Company banner"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
        {!business.bannerUrl && (
          <div className="absolute top-4 right-0 w-40 h-40 sm:w-56 sm:h-56 opacity-20 pointer-events-none">
            <Building2 className="w-full h-full text-white blur-[2px] scale-150 translate-x-10" />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3 sm:p-4">
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition bg-white/15 border-white/30 text-white hover:bg-white/25 dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/20"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            onClick={share}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full backdrop-blur-md border text-white text-xs font-bold transition bg-white/15 border-white/30 hover:bg-white/25 dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/20"
          >
            <Share2 size={14} /> {copied ? 'Link copied' : 'Share'}
          </button>
        </div>
      </div>

      {/* PROFILE CARD */}
      <div className="max-w-4xl mx-auto px-4 -mt-12 sm:-mt-14 relative z-10">
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-gray-100 p-4 sm:p-6">
          <div className="flex items-start gap-4">
            <img
              src={logo}
              alt={displayName}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-4 border-white bg-white shrink-0 shadow-lg -mt-2 sm:-mt-4"
            />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00A3FF] flex items-center gap-1">
                <CheckCircle2 size={12} /> Verified Company
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1 truncate">{displayName}</h1>
              {business.boosted && (!business.boostedUntil || new Date(business.boostedUntil) > new Date()) && (
                <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                  <Zap size={10} /> Boosted
                </span>
              )}
              {business.legalName && business.legalName !== displayName && (
                <p className="text-xs text-gray-500 mt-0.5 truncate">{business.legalName}</p>
              )}
              <p className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                {business.businessCategory && <span>{business.businessCategory}</span>}
                {business.industrySector && <><span>•</span><span>{business.industrySector}</span></>}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <StatBox label="Followers" value={followerCount} icon={Users} />
            <StatBox label="Events" value={events.length} icon={Calendar} />
            <StatBox label="Posts" value={posts.length} icon={Layers} />
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={toggleFollow}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${
                isFollowing
                  ? 'bg-blue-50 border border-blue-100 text-[#031A4A] hover:bg-blue-100'
                  : 'bg-[#031A4A] text-white hover:bg-[#003B99]'
              }`}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
            {business.website && (
              <a
                href={business.website.startsWith('http') ? business.website : `https://${business.website}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-800 text-sm font-bold hover:bg-gray-100 transition flex items-center gap-1.5"
              >
                <Globe size={15} /> Website
              </a>
            )}
          </div>
        </div>

        {/* TABS */}
        <div className="mt-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex items-center gap-1 max-w-sm">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                tab === t.id ? 'bg-[#00A3FF] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* CONTENT */}
      <div className="max-w-4xl mx-auto px-4 mt-5 space-y-5">

        {/* ABOUT */}
        {tab === 'about' && (
          <>
            {business.description && (
              <section className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-sm">
                <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> About
                </h2>
                <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{business.description}</p>
              </section>
            )}

            <section className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Contact & Location
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {business.companyEmail && (
                  <InfoRow icon={Mail} label="Email" value={business.companyEmail} href={`mailto:${business.companyEmail}`} />
                )}
                {business.contactNumber && (
                  <InfoRow icon={Phone} label="Phone" value={business.contactNumber} href={`tel:${business.contactNumber}`} />
                )}
                {business.website && (
                  <InfoRow
                    icon={Globe}
                    label="Website"
                    value={business.website.replace(/^https?:\/\//, '')}
                    href={business.website.startsWith('http') ? business.website : `https://${business.website}`}
                    external
                  />
                )}
                {business.establishmentYear && (
                  <InfoRow icon={Calendar} label="Established" value={business.establishmentYear} />
                )}
                {(business.fullAddress || business.district) && (
                  <div className="sm:col-span-2">
                    <InfoRow
                      icon={MapPin}
                      label="Address"
                      value={[business.fullAddress, business.district, business.province, business.country]
                        .filter(Boolean)
                        .join(', ')}
                    />
                  </div>
                )}
              </div>
              {business.googleMapsLocation && (
                <a
                  href={business.googleMapsLocation}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#00A3FF] hover:underline"
                >
                  Open in Google Maps <ExternalLink size={12} />
                </a>
              )}
            </section>

            {(business.productsServices || (business.services && business.services.length)) && (
              <section className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-sm">
                <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Products & Services
                </h2>
                {business.productsServices && (
                  <p className="text-sm text-gray-700 whitespace-pre-wrap mb-3">{business.productsServices}</p>
                )}
                {Array.isArray(business.services) && business.services.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {business.services.map((s, i) => (
                      <span key={i} className="text-xs font-bold text-[#0055FF] bg-[#E6F0FF] px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                        <BriefcaseBusiness size={12} /> {s}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}

            {business.operatingAreas && (
              <section className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-sm">
                <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Operating Areas
                </h2>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{business.operatingAreas}</p>
              </section>
            )}
          </>
        )}

        {/* OPPORTUNITIES — events + jobs + internships */}
        {tab === 'opportunities' && (
          <div className="space-y-6">

            {/* Events */}
            <section>
              <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Calendar size={18} className="text-[#00A3FF]" /> Events
                <span className="text-xs font-medium text-gray-400">({events.length})</span>
              </h2>
              {events.length === 0 ? (
                <EmptyBlock
                  icon={Calendar}
                  title="No events yet"
                  subtitle="This company hasn't published any events."
                />
              ) : (
                <div className="space-y-3">
                  {events.map((ev) => (
                    <EventRow key={ev._id} event={ev} onClick={() => navigate(`/events/${ev._id}`)} />
                  ))}
                </div>
              )}
            </section>

            {/* Jobs + Internships */}
            <section>
              <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Briefcase size={18} className="text-[#00A3FF]" /> Jobs & Internships
                <span className="text-xs font-medium text-gray-400">({jobs.length})</span>
              </h2>
              {jobs.length === 0 ? (
                <EmptyBlock
                  icon={Briefcase}
                  title="No openings yet"
                  subtitle="This company hasn't posted any jobs or internships."
                />
              ) : (
                <div className="space-y-3">
                  {jobs.map((job) => (
                    <JobRow key={job._id} job={job} onClick={() => navigate(`/job/${job._id}`)} />
                  ))}
                </div>
              )}
            </section>

          </div>
        )}

        {/* POSTS */}
        {tab === 'posts' && (
          <section className="space-y-4">
            {posts.length === 0 ? (
              <EmptyBlock
                icon={Layers}
                title="No posts yet"
                subtitle="This company hasn't posted anything."
              />
            ) : (
              posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  currentUser={user}
                  token={token}
                  onUpdate={(updated) =>
                    setPosts((current) =>
                      current.map((item) => (item._id === updated._id ? { ...item, ...updated } : item))
                    )
                  }
                  onDelete={(postId) =>
                    setPosts((current) => current.filter((item) => item._id !== postId))
                  }
                />
              ))
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/* ---------- helpers ---------- */

function StatBox({ label, value, icon: Icon }) {
  return (
    <div className="bg-gray-50 border border-gray-100 rounded-2xl p-3 text-center">
      <Icon size={16} className="mx-auto text-[#00A3FF] mb-1" />
      <p className="text-lg font-bold text-gray-900 leading-none">{value}</p>
      <p className="text-[9px] uppercase tracking-wider text-gray-500 mt-1">{label}</p>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value, href, external }) {
  const content = (
    <>
      <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
        <Icon size={16} className="text-[#00A3FF]" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{label}</p>
        <p className="text-sm font-semibold text-gray-800 break-words">{value}</p>
      </div>
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
        className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 transition"
      >
        {content}
        {external && <ExternalLink size={12} className="text-gray-400 mt-1" />}
      </a>
    );
  }
  return <div className="flex items-start gap-3 p-3">{content}</div>;
}

function EmptyBlock({ icon: Icon, title, subtitle }) {
  return (
    <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
      <Icon size={36} className="mx-auto text-gray-300 mb-3" />
      <h3 className="text-sm font-bold text-gray-900">{title}</h3>
      <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
    </div>
  );
}

function EventRow({ event, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition flex"
    >
      {event.bannerUrl ? (
        <img src={event.bannerUrl} alt="" className="w-28 h-28 object-cover shrink-0" />
      ) : (
        <div className="w-28 h-28 bg-gradient-to-br from-[#00A3FF] to-[#0055FF] shrink-0" />
      )}
      <div className="flex-1 min-w-0 p-4">
        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#00A3FF] bg-blue-50 px-2 py-0.5 rounded">
          {event.eventType || 'Event'}
        </span>
        <h3 className="text-sm font-bold text-gray-900 mt-1 truncate">{event.title}</h3>
        <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-2 flex-wrap">
          <span className="flex items-center gap-1">
            <Clock size={11} /> {event.eventStart ? new Date(event.eventStart).toLocaleDateString() : 'TBA'}
          </span>
          <span>•</span>
          <span>{event.mode || 'Online'}</span>
        </p>
      </div>
    </button>
  );
}

function JobRow({ job, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-white rounded-2xl border border-gray-100 p-4 hover:shadow-md transition flex items-start gap-3"
    >
      <div className="w-12 h-12 rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
        {job.business?.logoUrl ? (
          <img src={job.business.logoUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <Briefcase size={20} className="text-gray-400" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
          {job.type || 'Job'}
          {job.category ? ` • ${job.category}` : ''}
        </span>
        <h3 className="text-sm font-bold text-gray-900 mt-1 truncate">{job.title}</h3>
        <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-2 flex-wrap">
          <span className="flex items-center gap-1"><MapPin size={11} /> {job.location || '—'}</span>
          <span>•</span>
          <span>{job.workType || '—'}</span>
          {job.applicationDeadline && (
            <>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock size={11} /> Apply by {new Date(job.applicationDeadline).toLocaleDateString()}
              </span>
            </>
          )}
        </p>
        <p className="text-xs text-gray-700 line-clamp-2 mt-2">{job.description}</p>
      </div>
    </button>
  );
}