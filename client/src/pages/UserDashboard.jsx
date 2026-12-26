import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Calendar,
  Check,
  Copy,
  Crown,
  Eye,
  ExternalLink,
  FileText,
  Globe,
  GlobeLock,
  LayoutDashboard,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Save,
  Sparkles,
  TrendingUp,
  Trash2,
  Users,
} from 'lucide-react';
import { api, uploadPortfolioFile } from '../lib/api';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import EventCreateWizard from '../components/events/EventCreateWizard';

const DAYS = [7, 30, 60, 90];
const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'visitors', label: 'Profile Visitors', icon: Eye },
  { id: 'create', label: 'Create', icon: Plus },
  { id: 'portfolio', label: 'Portfolio', icon: Globe },
];

export default function UserDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [days, setDays] = useState(30);
  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [visitors, setVisitors] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEventWizard, setShowEventWizard] = useState(false);
  const [myJobs, setMyJobs] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [portfolioData, setPortfolioData] = useState(null);
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);

  const isPremium =
    user?.plan === 'premium' &&
    (!user?.planExpiresAt || new Date(user.planExpiresAt) > new Date());

  useEffect(() => {
    if (!user || !isPremium) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([
      api.getAnalyticsDashboard(days, token),
      api.getMyProfileVisitors(days, token),
    ])
      .then(([analyticsData, visitorsData]) => {
        if (cancelled) return;
        setAnalytics(analyticsData);
        setVisitors(visitorsData);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load dashboard');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [days, isPremium, token, user]);

  useEffect(() => {
    if (tab !== 'create' || !isPremium) return;
    let cancelled = false;
    setLoadingCreate(true);
    Promise.all([api.getMyJobs(token), api.getMyEvents(token)])
      .then(([jobs, events]) => {
        if (cancelled) return;
        setMyJobs(Array.isArray(jobs) ? jobs : []);
        setMyEvents(Array.isArray(events) ? events : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load your posts');
      })
      .finally(() => {
        if (!cancelled) setLoadingCreate(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, isPremium, token]);

  useEffect(() => {
    if (tab !== 'portfolio' || !isPremium) return;
    let cancelled = false;
    setLoadingPortfolio(true);
    api.getMyPortfolio(token)
      .then((data) => {
        if (!cancelled) setPortfolioData(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load portfolio');
      })
      .finally(() => {
        if (!cancelled) setLoadingPortfolio(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, isPremium, token]);

  if (!user) return null;

  if (!isPremium) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-xl border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-[#031A4A] to-[#0055FF] flex items-center justify-center">
            <Crown size={28} className="text-yellow-300" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Premium Feature</h2>
          <p className="text-sm text-gray-500 leading-relaxed mb-5">
            Analytics, profile visitors, and personal event/job creation are available for Nexora Premium members.
          </p>
          <button
            onClick={() => navigate('/premium', { replace: true })}
            className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF]"
          >
            View Plans
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      <div className="bg-gradient-to-br from-[#031A4A] via-[#0A1C4F] to-[#0055FF] pt-8 pb-8 px-4 rounded-b-[32px] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#00A3FF]/20 rounded-full blur-[80px] -mr-20 -mt-20" />
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="flex items-center justify-between mb-5">
            <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-white/10 border border-white/20 text-white">
              <ArrowLeft size={18} />
            </button>
            <select
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
              className="bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
            >
              {DAYS.map((value) => (
                <option key={value} value={value} className="text-gray-900">Last {value} days</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-4">
            <img
              src={user.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.name || 'user')}`}
              alt=""
              className="w-16 h-16 rounded-full border-4 border-white/20 object-cover bg-white"
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00A3FF] flex items-center gap-1">
                <Crown size={11} className="text-yellow-300" /> Nexora Premium
              </p>
              <h1 className="text-xl font-bold text-white">{user.name}'s Dashboard</h1>
              <p className="text-xs text-blue-200">Your personal analytics & creator hub</p>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky top-0 z-40 bg-[#F4F7FE]/95 backdrop-blur-md px-4 pt-3 pb-2">
        <div className="max-w-5xl mx-auto bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100 flex gap-1 overflow-x-auto">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? 'bg-gradient-to-r from-[#0055FF] to-[#00A3FF] text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={14} /> {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4 space-y-5">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
            {error}
          </div>
        )}
        {tab === 'portfolio' && loadingPortfolio ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-[#00A3FF]" />
          </div>
        ) : tab === 'portfolio' && portfolioData ? (
          <PortfolioTab
            token={token}
            data={portfolioData}
            onRefresh={() => api.getMyPortfolio(token)
              .then(setPortfolioData)
              .catch((err) => setError(err.message || 'Failed to refresh portfolio'))}
          />
        ) : loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-[#00A3FF]" />
          </div>
        ) : (
          <>
            {tab === 'overview' && analytics && <Overview analytics={analytics} days={days} />}
            {tab === 'analytics' && analytics && <Analytics analytics={analytics} />}
            {tab === 'visitors' && visitors && <Visitors visitors={visitors} days={days} />}
            {tab === 'create' && (
              <CreateTab
                jobs={myJobs}
                events={myEvents}
                loading={loadingCreate}
                onCreateEvent={() => setShowEventWizard(true)}
              />
            )}
          </>
        )}
      </div>

      {showEventWizard && (
        <EventCreateWizard
          onClose={() => setShowEventWizard(false)}
          onCreated={async () => {
            try {
              setMyEvents(await api.getMyEvents(token));
            } catch {
              setError('Event created, but the event list could not be refreshed');
            }
          }}
        />
      )}
    </div>
  );
}

function Overview({ analytics, days }) {
  const summary = analytics.summary || {};
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat icon={Users} label="Followers" value={summary.followers || 0} change={summary.followersChange} sub={`+${summary.newFollowers || 0} in ${days}d`} />
        <Stat icon={Eye} label="Profile Views" value={summary.totalViews || 0} change={summary.viewsChange} sub={`${summary.uniqueVisitors || 0} unique`} />
        <Stat icon={FileText} label="Posts" value={summary.posts || 0} />
        <Stat icon={TrendingUp} label="Following" value={summary.following || 0} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Follower Growth" subtitle={`Last ${days} days`}>
          <LineChart data={analytics.series?.growth || []} color="#00A3FF" />
        </Card>
        <Card title="Profile Views" subtitle={`Last ${days} days`}>
          <LineChart data={analytics.series?.views || []} color="#10B981" />
        </Card>
      </div>
      <Card title="Engagement" subtitle="Likes, comments, shares and saves">
        <EngagementChart data={analytics.series?.engagement || []} />
      </Card>
    </div>
  );
}

function Analytics({ analytics }) {
  const audiences = analytics.audiences || {};
  const posts = analytics.topPosts || [];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Top Occupations" subtitle="What your audience does">
          <Bars data={audiences.topOccupations || []} color="#00A3FF" />
        </Card>
        <Card title="Top Companies" subtitle="Where your followers work">
          <Bars data={audiences.topCompanies || []} color="#8B5CF6" />
        </Card>
      </div>
      <Card title="Audience Plans" subtitle="Free vs Plus vs Premium">
        <PlanBreakdown data={audiences.planBreakdown || []} />
      </Card>
      <Card title="Top Posts" subtitle="By total engagement">
        {posts.length === 0 ? (
          <p className="text-xs text-gray-400 py-6 text-center">No posts yet.</p>
        ) : (
          <div className="space-y-2">
            {posts.map((post, index) => (
              <div key={post._id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <span className="w-7 h-7 rounded-full bg-[#00A3FF]/10 text-[#00A3FF] flex items-center justify-center font-bold text-xs">
                  {index + 1}
                </span>
                <div className="flex-1">
                  <p className="text-xs font-bold text-gray-900">Post {String(post._id).slice(-6)}</p>
                  <p className="text-[10px] text-gray-500">
                    {post.likes} likes · {post.comments} comments · {post.shares} shares · {post.saves} saves
                  </p>
                </div>
                <span className="text-sm font-extrabold text-[#00A3FF]">{post.engagement}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function Visitors({ visitors, days }) {
  const list = visitors.visitors || [];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Metric label="Total Visits" value={visitors.totalVisits || 0} sub={`Last ${days} days`} />
        <Metric label="Unique Visitors" value={visitors.uniqueVisitors || 0} sub="Distinct people" blue />
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
          <Eye size={16} className="text-[#00A3FF]" />
          <h3 className="text-sm font-bold text-gray-900">Who visited your profile</h3>
        </div>
        {list.length === 0 ? (
          <p className="p-8 text-center text-xs text-gray-500">No visitors yet.</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {list.map((visitor) => (
              <button
                key={visitor._id}
                onClick={() => window.location.assign(`/profile/${visitor.username || visitor._id}`)}
                className="w-full text-left p-3 flex items-center gap-3 hover:bg-gray-50"
              >
                <img
                  src={visitor.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(visitor.name || 'user')}`}
                  alt=""
                  className="w-10 h-10 rounded-full border border-gray-200 object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate flex items-center gap-1">
                    {visitor.name}
                    {visitor.plan === 'premium' && <Crown size={12} className="text-yellow-500" />}
                    {visitor.plan === 'plus' && <Sparkles size={12} className="text-[#00A3FF]" />}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate">{visitor.occupation || 'Member'}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold">{visitor.visits} visit{visitor.visits !== 1 ? 's' : ''}</p>
                  <p className="text-[10px] text-gray-400">{new Date(visitor.lastVisit).toLocaleDateString()}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CreateTab({ jobs, events, loading, onCreateEvent }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-5">
      <CreateCard
        icon={Briefcase}
        title="Jobs & Internships"
        description="Post jobs and internships without registering a business."
        button="Post a Job or Internship"
        onClick={() => navigate('/work/create')}
      />
      <CreateCard
        icon={Calendar}
        title="Events"
        description="Create events, workshops, and meetups for the Nexora community."
        button="Create an Event"
        onClick={onCreateEvent}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ListCard title={`My Jobs (${jobs.length})`} loading={loading} empty="You haven't posted any jobs yet." items={jobs} path="/job/" />
        <ListCard title={`My Events (${events.length})`} loading={loading} empty="You haven't created any events yet." items={events} path="/events/" />
      </div>
    </div>
  );
}

function CreateCard({ icon: Icon, title, description, button, onClick }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <h2 className="text-sm font-bold text-gray-900 mb-1 flex items-center gap-2">
        <Icon size={16} className="text-[#00A3FF]" /> {title}
      </h2>
      <p className="text-xs text-gray-500 mb-4">{description}</p>
      <button onClick={onClick} className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF] flex items-center justify-center gap-2">
        <Plus size={16} /> {button}
      </button>
    </div>
  );
}

function ListCard({ title, loading, empty, items, path }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-bold text-gray-900">{title}</h3>
      </div>
      {loading ? (
        <div className="p-6 flex justify-center"><Loader2 className="animate-spin text-[#00A3FF]" /></div>
      ) : items.length === 0 ? (
        <p className="p-6 text-center text-xs text-gray-400">{empty}</p>
      ) : (
        <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
          {items.map((item) => (
            <button key={item._id} onClick={() => window.location.assign(`${path}${item._id}`)} className="w-full text-left p-3 hover:bg-gray-50">
              <p className="text-xs font-bold text-gray-900 truncate">{item.title}</p>
              <p className="text-[10px] text-gray-500">
                {item.type || item.eventType || 'Event'} · {item.status || 'Draft'}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PortfolioTab({ token, data, onRefresh }) {
  const { portfolio, user, publicUrl, publicPathUrl } = data;
  const [sub, setSub] = useState('hero');
  const [enabled, setEnabled] = useState(portfolio.enabled);
  const [slug, setSlug] = useState(portfolio.slug || '');
  const [headline, setHeadline] = useState(portfolio.headline || '');
  const [tagline, setTagline] = useState(portfolio.tagline || '');
  const [typingRoles, setTypingRoles] = useState(portfolio.typingRoles || []);
  const [location, setLocation] = useState(portfolio.location || '');
  const [availability, setAvailability] = useState(portfolio.availability || '');
  const [cvUrl, setCvUrl] = useState(portfolio.cvUrl || '');
  const [hireMeEmail, setHireMeEmail] = useState(portfolio.hireMeEmail || '');
  const [about, setAbout] = useState(portfolio.about || '');
  const [aboutImageUrl, setAboutImageUrl] = useState(portfolio.aboutImageUrl || '');
  const [goals, setGoals] = useState(portfolio.goals || []);
  const [theme, setTheme] = useState(portfolio.theme || 'gradient');
  const [accentColor, setAccentColor] = useState(portfolio.accentColor || '#00A3FF');
  const [contactEmail, setContactEmail] = useState(portfolio.contactEmail || '');
  const [contactPhone, setContactPhone] = useState(portfolio.contactPhone || '');
  const [contactAddress, setContactAddress] = useState(portfolio.contactAddress || '');
  const [googleMapsEmbedUrl, setGoogleMapsEmbedUrl] = useState(portfolio.googleMapsEmbedUrl || '');
  const [googleMapsLocation, setGoogleMapsLocation] = useState(portfolio.googleMapsLocation || '');
  const [socialLinks, setSocialLinks] = useState(portfolio.socialLinks || []);
  const [sections, setSections] = useState(portfolio.sections || {});
  const [projects, setProjects] = useState(portfolio.projects || []);
  const [services, setServices] = useState(portfolio.services || []);
  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    link: '',
    tags: '',
  });
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [addingProject, setAddingProject] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const baseDomain = window.location.hostname.replace(/^www\./, '');
  const port = window.location.port ? `:${window.location.port}` : '';
  const subdomainUrl = slug ? `${slug}.${baseDomain}${port}` : '';

  useEffect(() => {
    setEnabled(portfolio.enabled);
    setSlug(portfolio.slug || '');
    setHeadline(portfolio.headline || '');
    setTagline(portfolio.tagline || '');
    setTypingRoles(portfolio.typingRoles || []);
    setLocation(portfolio.location || '');
    setAvailability(portfolio.availability || '');
    setCvUrl(portfolio.cvUrl || '');
    setHireMeEmail(portfolio.hireMeEmail || '');
    setAbout(portfolio.about || '');
    setAboutImageUrl(portfolio.aboutImageUrl || '');
    setGoals(portfolio.goals || []);
    setTheme(portfolio.theme || 'gradient');
    setAccentColor(portfolio.accentColor || '#00A3FF');
    setContactEmail(portfolio.contactEmail || '');
    setContactPhone(portfolio.contactPhone || '');
    setContactAddress(portfolio.contactAddress || '');
    setGoogleMapsEmbedUrl(portfolio.googleMapsEmbedUrl || '');
    setGoogleMapsLocation(portfolio.googleMapsLocation || '');
    setSocialLinks(portfolio.socialLinks || []);
    setSections(portfolio.sections || {});
    setProjects(portfolio.projects || []);
    setServices(portfolio.services || []);
  }, [portfolio]);

  if (sub !== 'hero') {
    return (
      <PortfolioSubtabEditor
        sub={sub}
        setSub={setSub}
        portfolio={portfolio}
        token={token}
        onRefresh={onRefresh}
      />
    );
  }

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await api.updateMyPortfolio({
        slug,
        headline,
        tagline,
        typingRoles,
        location,
        availability,
        cvUrl,
        hireMeEmail,
        about,
        aboutImageUrl,
        goals,
        theme,
        accentColor,
        contactEmail,
        contactPhone,
        contactAddress,
        googleMapsEmbedUrl,
        googleMapsLocation,
        socialLinks,
        sections,
      }, token);
      onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save portfolio');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (next) => {
    setToggling(true);
    setError('');
    try {
      await api.togglePortfolio(next, token);
      setEnabled(next);
      onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to toggle portfolio');
    } finally {
      setToggling(false);
    }
  };

  const copyUrl = async () => {
    const url = subdomainUrl
      ? `${window.location.protocol}//${subdomainUrl}`
      : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Unable to copy the portfolio URL');
    }
  };

  const addProject = async () => {
    if (!newProject.title.trim()) {
      setError('Project title is required');
      return;
    }
    setAddingProject(true);
    setError('');
    try {
      const result = await api.addPortfolioProject({
        title: newProject.title.trim(),
        description: newProject.description.trim(),
        link: newProject.link.trim(),
        tags: newProject.tags
          ? newProject.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
          : [],
      }, token);
      setProjects(result.projects || []);
      setNewProject({ title: '', description: '', link: '', tags: '' });
    } catch (err) {
      setError(err.message || 'Failed to add project');
    } finally {
      setAddingProject(false);
    }
  };

  const removeProject = async (id) => {
    if (!window.confirm('Remove this project?')) return;
    try {
      const result = await api.removePortfolioProject(id, token);
      setProjects(result.projects || []);
    } catch (err) {
      setError(err.message || 'Failed to remove project');
    }
  };

  const visibleUrl = subdomainUrl
    ? `${window.location.protocol}//${subdomainUrl}`
    : publicPathUrl || (publicUrl ? `https://${publicUrl}` : '');

  return (
    <div className="space-y-5">
      <PortfolioSubtabNav sub={sub} setSub={setSub} />
      <div className={`rounded-2xl p-6 border-2 ${
        enabled
          ? 'bg-gradient-to-br from-emerald-50 to-white border-emerald-200'
          : 'bg-white border-gray-100'
      }`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {enabled
                ? <Globe size={18} className="text-emerald-600" />
                : <GlobeLock size={18} className="text-gray-400" />}
              <h2 className="text-lg font-bold text-gray-900">Portfolio Website</h2>
            </div>
            <p className="text-xs text-gray-600">
              {enabled
                ? 'Your public portfolio is live.'
                : 'Turn on a public portfolio at your personal URL.'}
            </p>
          </div>
          <button
            onClick={() => toggle(!enabled)}
            disabled={toggling}
            className={`relative w-14 h-8 rounded-full transition ${
              enabled ? 'bg-emerald-500' : 'bg-gray-300'
            }`}
          >
            <span className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${
              enabled ? 'left-7' : 'left-1'
            }`} />
          </button>
        </div>

        {enabled && visibleUrl && (
          <div className="mt-4 bg-white border border-emerald-100 rounded-xl p-3 flex items-center gap-2">
            <Link2 size={14} className="text-emerald-600 shrink-0" />
            <a
              href={visibleUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-emerald-700 truncate flex-1 hover:underline"
            >
              {visibleUrl}
            </a>
            <button onClick={copyUrl} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
            <a href={visibleUrl} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700">
              <ExternalLink size={14} />
            </a>
          </div>
        )}
        {enabled && visibleUrl && (
          <div className="mt-4 flex items-center gap-4 bg-white border border-emerald-100 rounded-xl p-3">
            <div className="bg-white p-2 rounded-lg">
              <QRCodeSVG value={visibleUrl} size={92} level="M" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">Portfolio QR code</p>
              <p className="text-[10px] text-gray-500 mt-1">
                Scan to open your portfolio website.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <Pencil size={16} className="text-[#00A3FF]" /> Portfolio Content
        </h3>
        <Field label="Site Slug">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5">
            <input
              value={slug}
              onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30))}
              placeholder="yourname"
              className="flex-1 bg-transparent text-sm outline-none"
            />
            <span className="text-xs text-gray-400 font-mono">
              .{window.location.hostname.replace(/^www\./, '')}
            </span>
          </div>
        </Field>
        <Field label="Headline">
          <input value={headline} onChange={(event) => setHeadline(event.target.value)} maxLength={120} className="input" />
        </Field>
        <Field label="Tagline">
          <input value={tagline} onChange={(event) => setTagline(event.target.value)} maxLength={200} className="input" />
        </Field>
        <Field label="Typing Roles (comma-separated)">
          <input
            value={typingRoles.join(', ')}
            onChange={(event) => setTypingRoles(
              event.target.value.split(',').map((value) => value.trim()).filter(Boolean)
            )}
            className="input"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Location">
            <input value={location} onChange={(event) => setLocation(event.target.value)} className="input" />
          </Field>
          <Field label="Availability">
            <select value={availability} onChange={(event) => setAvailability(event.target.value)} className="input">
              <option value="">Not specified</option>
              <option value="available">Available for work</option>
              <option value="busy">Busy</option>
              <option value="not_available">Not available</option>
            </select>
          </Field>
        </div>
        <Field label="CV / Resume URL">
          <div className="flex gap-2">
            <input value={cvUrl} onChange={(event) => setCvUrl(event.target.value)} className="input" />
            <label className="px-3 py-2.5 rounded-xl bg-gray-100 text-xs font-bold cursor-pointer flex items-center">
              {uploadingCv ? 'Uploading...' : 'Upload'}
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setUploadingCv(true);
                  try {
                    setCvUrl(await uploadPortfolioFile(file, token));
                  } catch (err) {
                    setError(err.message || 'Upload failed');
                  } finally {
                    setUploadingCv(false);
                  }
                }}
              />
            </label>
          </div>
        </Field>
        <Field label="Hire Me Email">
          <input value={hireMeEmail} onChange={(event) => setHireMeEmail(event.target.value)} className="input" />
        </Field>
        <Field label="About">
          <textarea value={about} onChange={(event) => setAbout(event.target.value)} rows={4} maxLength={2000} className="input resize-none" />
        </Field>
        <Field label="About Page Image URL">
          <input value={aboutImageUrl} onChange={(event) => setAboutImageUrl(event.target.value)} className="input" />
        </Field>
        <Field label="Goals (comma-separated)">
          <input
            value={goals.join(', ')}
            onChange={(event) => setGoals(event.target.value.split(',').map((value) => value.trim()).filter(Boolean))}
            className="input"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Theme">
            <select value={theme} onChange={(event) => setTheme(event.target.value)} className="input">
              <option value="gradient">Gradient</option>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="minimal">Minimal</option>
            </select>
          </Field>
          <Field label="Accent Color">
            <div className="flex gap-2">
              <input type="color" value={accentColor} onChange={(event) => setAccentColor(event.target.value)} className="w-10 h-10 rounded-lg" />
              <input value={accentColor} onChange={(event) => setAccentColor(event.target.value)} className="input font-mono" />
            </div>
          </Field>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <h3 className="text-sm font-bold text-gray-900 mb-3">Visible Sections</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {(Array.isArray(sections) ? sections : []).map((section, index) => (
            <button
              key={section.key}
              onClick={() => setSections(sections.map((item, i) => (
                i === index ? { ...item, visible: !item.visible } : item
              )))}
              className={`py-2 px-3 rounded-lg text-xs font-bold border ${
                section.visible
                  ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]'
                  : 'border-gray-200 text-gray-500'
              }`}
            >
              {section.label || section.key}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h3 className="text-sm font-bold text-gray-900 mb-3">Profile Skills</h3>
          <p className="text-xs text-gray-500 mb-3">
            Skills are loaded from your Nexora profile.
          </p>
          <div className="flex flex-wrap gap-2">
            {(user?.skills || []).map((skill, index) => (
              <span key={`${skill}-${index}`} className="text-xs font-bold px-3 py-1.5 rounded-full bg-blue-50 text-[#00A3FF]">
                {skill}
              </span>
            ))}
            {(user?.skills || []).length === 0 && (
              <p className="text-xs text-gray-400">Add skills to your profile to show them here.</p>
            )}
          </div>
        </div>

        <PortfolioArrayEditor
          section="services"
          title="Services"
          fields={[
            ['title', 'Service Title', true],
            ['description', 'Description', false, 'textarea'],
            ['icon', 'Icon / Emoji'],
            ['priceRange', 'Price Range'],
            ['featured', 'Featured', false, 'checkbox'],
          ]}
          items={services}
          token={token}
          onItems={setServices}
          onRefresh={onRefresh}
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
        <h3 className="text-sm font-bold text-gray-900">Contact & Social</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} placeholder="Contact email" className="input" />
          <input value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} placeholder="Contact phone" className="input" />
          <input value={contactAddress} onChange={(event) => setContactAddress(event.target.value)} placeholder="Address" className="input md:col-span-2" />
          <input value={googleMapsEmbedUrl} onChange={(event) => setGoogleMapsEmbedUrl(event.target.value)} placeholder="Google Maps embed URL" className="input md:col-span-2" />
          <input value={googleMapsLocation} onChange={(event) => setGoogleMapsLocation(event.target.value)} placeholder="Open in Maps URL" className="input md:col-span-2" />
        </div>
        {socialLinks.map((link, index) => (
          <div key={index} className="flex gap-2">
            <input
              value={link.platform || ''}
              onChange={(event) => {
                const next = [...socialLinks];
                next[index] = { ...next[index], platform: event.target.value };
                setSocialLinks(next);
              }}
              placeholder="Platform"
              className="w-32 input"
            />
            <input
              value={link.url || ''}
              onChange={(event) => {
                const next = [...socialLinks];
                next[index] = { ...next[index], url: event.target.value };
                setSocialLinks(next);
              }}
              placeholder="https://..."
              className="flex-1 input"
            />
            <button onClick={() => setSocialLinks(socialLinks.filter((_, i) => i !== index))} className="p-2 text-red-500">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <button onClick={() => setSocialLinks([...socialLinks, { platform: '', url: '' }])} className="text-xs font-bold text-[#00A3FF] flex items-center gap-1">
          <Plus size={12} /> Add social link
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">{error}</div>}

      <button onClick={save} disabled={saving} className="w-full py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#0055FF] to-[#00A3FF] disabled:opacity-50 flex items-center justify-center gap-2">
        {saving ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : <><Save size={16} /> Save Portfolio</>}
      </button>

      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <h3 className="text-sm font-bold text-gray-900 mb-3">Projects ({projects.length})</h3>
        <div className="space-y-2 mb-4">
          {projects.map((project) => (
            <div key={project._id} className="p-3 rounded-xl bg-gray-50 flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-900 truncate">{project.title}</p>
                <p className="text-xs text-gray-500 truncate">{project.description}</p>
              </div>
              <button onClick={() => removeProject(project._id)} className="p-1.5 text-red-500">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <div className="space-y-2 border-t border-gray-100 pt-4">
          <input value={newProject.title} onChange={(event) => setNewProject({ ...newProject, title: event.target.value })} placeholder="Project title *" className="input" />
          <textarea value={newProject.description} onChange={(event) => setNewProject({ ...newProject, description: event.target.value })} rows={2} placeholder="Description" className="input resize-none" />
          <div className="grid grid-cols-2 gap-2">
            <input value={newProject.link} onChange={(event) => setNewProject({ ...newProject, link: event.target.value })} placeholder="Link" className="input" />
            <input value={newProject.tags} onChange={(event) => setNewProject({ ...newProject, tags: event.target.value })} placeholder="Tags (comma)" className="input" />
          </div>
          <button onClick={addProject} disabled={addingProject} className="w-full py-2 rounded-lg text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50">
            {addingProject ? 'Adding...' : 'Add Project'}
          </button>
        </div>
      </div>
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

const PORTFOLIO_SUBTABS = [
  'hero', 'about', 'projects', 'blog', 'appearance', 'analytics', 'messages',
];

function PortfolioSubtabNav({ sub, setSub }) {
  return (
    <div className="bg-white rounded-2xl p-1.5 border border-gray-100 shadow-sm flex gap-1 overflow-x-auto">
      {PORTFOLIO_SUBTABS.map((key) => (
        <button
          key={key}
          onClick={() => setSub(key)}
          className={`px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap ${
            sub === key
              ? 'bg-gradient-to-r from-[#0055FF] to-[#00A3FF] text-white'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          {key.charAt(0).toUpperCase() + key.slice(1)}
        </button>
      ))}
    </div>
  );
}

function PortfolioSubtabEditor({ sub, setSub, portfolio, token, onRefresh }) {
  const [p, setP] = useState(portfolio);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setP(portfolio);
  }, [portfolio]);

  const save = async (patch = {}) => {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await api.updateMyPortfolio({ ...p, ...patch }, token);
      setP((current) => ({ ...current, ...patch }));
      setSaved(true);
      onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (sub === 'analytics') {
    return (
      <div className="space-y-4">
        <PortfolioSubtabNav sub={sub} setSub={setSub} />
        <PortfolioAnalytics token={token} />
        <PortfolioSettingsEditor
          sub="seo"
          p={p}
          setP={setP}
          save={save}
          saving={saving}
          error={error}
          saved={saved}
        />
      </div>
    );
  }

  if (sub === 'messages') {
    return (
      <div className="space-y-4">
        <PortfolioSubtabNav sub={sub} setSub={setSub} />
        <PortfolioMessages token={token} />
      </div>
    );
  }

  if (sub === 'appearance') {
    return (
      <div className="space-y-4">
        <PortfolioSubtabNav sub={sub} setSub={setSub} />
        <PortfolioSettingsEditor
          sub={sub}
          p={p}
          setP={setP}
          save={save}
          saving={saving}
          error={error}
          saved={saved}
        />
      </div>
    );
  }

  if (sub === 'about') {
    return (
      <div className="space-y-4">
        <PortfolioSubtabNav sub={sub} setSub={setSub} />
        <PortfolioAboutEditor p={p} setP={setP} save={save} saving={saving} error={error} saved={saved} />
        <PortfolioArrayEditor
          section="certificates"
          title="Certificates"
          fields={[
            ['title', 'Certificate Title', true],
            ['issuer', 'Issuing Organization'],
            ['issueDate', 'Issue Date'],
            ['imageUrl', 'Image URL'],
            ['pdfUrl', 'PDF URL'],
            ['verifyUrl', 'Verification URL'],
          ]}
          items={p.certificates || []}
          token={token}
          onItems={(items) => setP((current) => ({ ...current, certificates: items }))}
          onRefresh={onRefresh}
        />
      </div>
    );
  }

  const arrayConfig = {
    projects: {
      title: 'Projects',
      fields: [
        ['title', 'Title', true],
        ['description', 'Description', false, 'textarea'],
        ['link', 'Live Demo URL'],
        ['repoUrl', 'Repository URL'],
        ['category', 'Category'],
        ['tags', 'Tags (comma)', false, 'csv'],
        ['featured', 'Featured', false, 'checkbox'],
        ['imageUrl', 'Cover Image URL'],
      ],
    },
    posts: {
      title: 'Blog Posts',
      fields: [
        ['title', 'Title', true],
        ['excerpt', 'Excerpt'],
        ['content', 'Content', false, 'textarea'],
        ['coverImageUrl', 'Cover Image URL'],
        ['featuredImageUrl', 'Featured Image URL'],
        ['fontFamily', 'Font Family'],
        ['scheduledAt', 'Scheduled At (ISO date)', false, 'datetime'],
        ['tags', 'Tags (comma)', false, 'csv'],
        ['published', 'Published', false, 'checkbox'],
      ],
    },
  };
  const config = arrayConfig[sub];
  if (!config) return null;

  return (
    <div className="space-y-4">
      <PortfolioSubtabNav sub={sub} setSub={setSub} />
      <PortfolioArrayEditor
        section={sub}
        title={config.title}
        fields={config.fields}
        items={p[sub] || []}
        token={token}
        onItems={(items) => setP((current) => ({ ...current, [sub]: items }))}
        onRefresh={onRefresh}
      />
    </div>
  );
}

function PortfolioArrayEditor({ section, title, fields, items, token, onItems, onRefresh }) {
  const [form, setForm] = useState({});
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');

  const apiName = section.charAt(0).toUpperCase() + section.slice(1);
  const add = api[`addPortfolio${apiName}`];
  const update = api[`updatePortfolio${apiName}`];
  const remove = api[`removePortfolio${apiName}`];

  const submit = async () => {
    setError('');
    const payload = {};
    for (const [key, , , type] of fields) {
      if (type === 'csv') {
        payload[key] = String(form[key] || '')
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean);
      } else if (type === 'number') {
        payload[key] = form[key] === '' ? undefined : Number(form[key]);
      } else if (type === 'checkbox') {
        payload[key] = Boolean(form[key]);
      } else {
        payload[key] = form[key];
      }
    }
    try {
      const result = editing
        ? await update(editing, payload, token)
        : await add(payload, token);
      onItems(result.items || []);
      setForm({});
      setEditing(null);
      setOpen(false);
      onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save');
    }
  };

  const deleteItem = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      const result = await remove(id, token);
      onItems(result.items || []);
      onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to delete');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-900">{title} ({items.length})</h3>
        <button onClick={() => { setForm({}); setEditing(null); setOpen(true); }} className="text-xs font-bold text-[#00A3FF] flex items-center gap-1">
          <Plus size={14} /> Add
        </button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {open && (
        <div className="bg-gray-50 rounded-xl p-4 space-y-3">
          {fields.map(([key, label, required, type]) => (
            <div key={key}>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {label}{required && <span className="text-red-500">*</span>}
              </label>
              {type === 'textarea' ? (
                <textarea value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} rows={3} className="input resize-none" />
              ) : type === 'checkbox' ? (
                <input type="checkbox" checked={Boolean(form[key])} onChange={(event) => setForm({ ...form, [key]: event.target.checked })} />
              ) : type === 'datetime' ? (
                <input type="datetime-local" value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className="input" />
              ) : (
                <input type={type === 'number' ? 'number' : 'text'} value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className="input" />
              )}
            </div>
          ))}
          <div className="flex gap-2">
            <button onClick={() => setOpen(false)} className="flex-1 py-2 rounded-lg border border-gray-200 text-sm">Cancel</button>
            <button onClick={submit} className="flex-1 py-2 rounded-lg text-sm font-bold text-white bg-[#00A3FF]">{editing ? 'Update' : 'Add'}</button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item._id} className="flex items-start gap-2 p-3 rounded-xl bg-gray-50">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{item.title || item.clientName || 'Item'}</p>
              <p className="text-xs text-gray-500 truncate">{item.description || item.content || item.issuer || ''}</p>
            </div>
            <button onClick={() => {
              setEditing(item._id);
              setForm({
                ...item,
                tags: Array.isArray(item.tags) ? item.tags.join(', ') : '',
              });
              setOpen(true);
            }} className="p-1.5 text-[#00A3FF]"><Pencil size={14} /></button>
            <button onClick={() => deleteItem(item._id)} className="p-1.5 text-red-500"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function PortfolioAboutEditor({ p, setP, save, saving, error, saved }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
      <h3 className="text-sm font-bold text-gray-900">About</h3>
      <Field label="About"><textarea value={p.about || ''} onChange={(event) => setP({ ...p, about: event.target.value })} rows={4} maxLength={4000} className="input resize-none" /></Field>
      <Field label="Career Objective"><textarea value={p.careerObjective || ''} onChange={(event) => setP({ ...p, careerObjective: event.target.value })} rows={2} maxLength={600} className="input resize-none" /></Field>
      <Field label="Interests (comma)">
        <input value={(p.interests || []).join(', ')} onChange={(event) => setP({
          ...p,
          interests: event.target.value.split(',').map((value) => value.trim()).filter(Boolean),
        })} className="input" />
      </Field>
      <Field label="Achievements (comma)">
        <input value={(p.achievements || []).join(', ')} onChange={(event) => setP({
          ...p,
          achievements: event.target.value.split(',').map((value) => value.trim()).filter(Boolean),
        })} className="input" />
      </Field>
      <Field label="Work Philosophy"><textarea value={p.philosophy || ''} onChange={(event) => setP({ ...p, philosophy: event.target.value })} rows={2} maxLength={600} className="input resize-none" /></Field>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {saved && <p className="text-xs text-emerald-600">Saved</p>}
      <button onClick={() => save()} disabled={saving} className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF]">
        {saving ? 'Saving...' : 'Save About'}
      </button>
    </div>
  );
}

function PortfolioSettingsEditor({ sub, p, setP, save, saving, error, saved }) {
  if (sub === 'appearance') {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
        <h3 className="text-sm font-bold text-gray-900">Appearance</h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Theme">
            <select value={p.theme || 'gradient'} onChange={(event) => setP({ ...p, theme: event.target.value })} className="input">
              {['gradient', 'dark', 'light', 'minimal', 'ocean', 'sunset'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </Field>
          <Field label="Template">
            <select value={p.template || 'modern'} onChange={(event) => setP({ ...p, template: event.target.value })} className="input">
              {['modern', 'classic', 'creative', 'minimal'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </Field>
          <Field label="Font">
            <select value={p.fontFamily || 'inter'} onChange={(event) => setP({ ...p, fontFamily: event.target.value })} className="input">
              {['inter', 'poppins', 'dm', 'space'].map((value) => <option key={value}>{value}</option>)}
            </select>
          </Field>
          <Field label="Accent">
            <input type="color" value={p.accentColor || '#00A3FF'} onChange={(event) => setP({ ...p, accentColor: event.target.value })} className="w-full h-10" />
          </Field>
        </div>
        <div className="space-y-2">
          {(p.sections || []).map((section, index) => (
            <div key={section.key} className="flex gap-2 items-center bg-gray-50 p-2 rounded-lg">
              <input type="checkbox" checked={section.visible} onChange={(event) => setP({
                ...p,
                sections: p.sections.map((item, i) => i === index ? { ...item, visible: event.target.checked } : item),
              })} />
              <input value={section.label || ''} onChange={(event) => setP({
                ...p,
                sections: p.sections.map((item, i) => i === index ? { ...item, label: event.target.value } : item),
              })} className="input" />
              <input type="number" value={section.order || 0} onChange={(event) => setP({
                ...p,
                sections: p.sections.map((item, i) => i === index ? { ...item, order: Number(event.target.value) } : item),
              })} className="w-16 input" />
            </div>
          ))}
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        {saved && <p className="text-xs text-emerald-600">Saved</p>}
        <button onClick={() => save()} disabled={saving} className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF]">
          {saving ? 'Saving...' : 'Save Appearance'}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
      <h3 className="text-sm font-bold text-gray-900">SEO Settings</h3>
      <Field label="SEO Title"><input value={p.seoTitle || ''} onChange={(event) => setP({ ...p, seoTitle: event.target.value })} maxLength={120} className="input" /></Field>
      <Field label="Meta Description"><textarea value={p.seoDescription || ''} onChange={(event) => setP({ ...p, seoDescription: event.target.value })} maxLength={200} rows={3} className="input resize-none" /></Field>
      <Field label="Keywords (comma)">
        <input value={(p.seoKeywords || []).join(', ')} onChange={(event) => setP({
          ...p,
          seoKeywords: event.target.value.split(',').map((value) => value.trim()).filter(Boolean),
        })} className="input" />
      </Field>
      <Field label="OG Image URL"><input value={p.ogImageUrl || ''} onChange={(event) => setP({ ...p, ogImageUrl: event.target.value })} className="input" /></Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={Boolean(p.noIndex)} onChange={(event) => setP({ ...p, noIndex: event.target.checked })} /> Hide from search engines
      </label>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {saved && <p className="text-xs text-emerald-600">Saved</p>}
      <button onClick={() => save()} disabled={saving} className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF]">
        {saving ? 'Saving...' : 'Save SEO'}
      </button>
    </div>
  );
}

function PortfolioAnalytics({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.getPortfolioAnalytics(30, token)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);
  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;
  if (!data) return <p className="text-xs text-gray-400">No analytics yet.</p>;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          ['Total Views', data.totals.views],
          ['Unique', data.totals.uniqueVisitors],
          ['CV Downloads', data.totals.resumeDownloads],
          ['Messages', data.totals.contactSubmissions],
          ['Project Views', data.totals.projectViews],
        ].map(([label, value]) => (
          <div key={label} className="bg-white rounded-2xl p-4 border border-gray-100">
            <p className="text-[10px] uppercase text-gray-400 font-bold">{label}</p>
            <p className="text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>
      <Card title="Daily Visitors" subtitle="Last 30 days">
        <LineChart data={(data.daily || []).map((item) => ({
          date: item.date,
          label: item.date.slice(5),
          value: item.count,
        }))} color="#00A3FF" />
      </Card>
    </div>
  );
}

function PortfolioMessages({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    api.getPortfolioMessages(token)
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load messages'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.markPortfolioMessageRead(id, token);
      load();
    } catch (err) {
      setError(err.message || 'Failed to mark read');
    }
  };

  const deleteMessage = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await api.deletePortfolioMessage(id, token);
      load();
    } catch (err) {
      setError(err.message || 'Failed to delete');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;
  }
  return (
    <div className="space-y-4">
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <h3 className="text-sm font-bold text-gray-900">
          Contact Messages ({data?.unread || 0} unread)
        </h3>
      </div>
      {(data?.messages || []).map((message) => (
        <div key={message._id} className={`bg-white rounded-2xl border p-5 ${
          message.read ? 'border-gray-100' : 'border-[#00A3FF]'
        }`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-gray-900">{message.name}</p>
              <a href={`mailto:${message.email}`} className="text-xs text-[#00A3FF]">{message.email}</a>
              <p className="text-[10px] text-gray-400 mt-1">{new Date(message.createdAt).toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              {!message.read && (
                <button onClick={() => markRead(message._id)} className="text-xs font-bold text-[#00A3FF]">Mark read</button>
              )}
              <button onClick={() => deleteMessage(message._id)} className="text-xs font-bold text-red-500">Delete</button>
            </div>
          </div>
          <p className="text-sm text-gray-600 mt-4 whitespace-pre-wrap">{message.message}</p>
        </div>
      ))}
      {(data?.messages || []).length === 0 && (
        <p className="text-xs text-gray-400 text-center py-8">No contact messages yet.</p>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, change, sub }) {
  const positive = change === undefined || change >= 0;
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
          <Icon size={16} className="text-[#00A3FF]" />
        </div>
        {change !== undefined && (
          <span className={`text-[10px] font-bold flex items-center ${positive ? 'text-emerald-600' : 'text-red-500'}`}>
            {positive ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}{Math.abs(change)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-extrabold text-gray-900">{value}</p>
      <p className="text-[10px] font-bold text-gray-500 uppercase">{label}</p>
      {sub && <p className="text-[10px] text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

function Metric({ label, value, sub, blue }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100">
      <p className="text-[10px] font-bold text-gray-400 uppercase">{label}</p>
      <p className={`text-3xl font-extrabold ${blue ? 'text-[#00A3FF]' : 'text-gray-900'}`}>{value}</p>
      <p className="text-[11px] text-gray-500 mt-1">{sub}</p>
    </div>
  );
}

function Card({ title, subtitle, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5">
      <h3 className="text-sm font-bold text-gray-900">{title}</h3>
      {subtitle && <p className="text-[10px] text-gray-500 mt-0.5 mb-3">{subtitle}</p>}
      {children}
    </div>
  );
}

function LineChart({ data, color }) {
  const [hover, setHover] = useState(null);
  if (!data.length) return <p className="text-xs text-gray-400 text-center py-8">No data yet.</p>;
  const width = 480;
  const height = 140;
  const padding = 24;
  const max = Math.max(...data.map((item) => item.value), 1);
  const step = (width - padding * 2) / Math.max(data.length - 1, 1);
  const points = data.map((item, index) => ({
    x: padding + index * step,
    y: height - padding - (item.value / max) * (height - padding * 2),
    ...item,
  }));
  const path = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x},${point.y}`).join(' ');
  const area = `${path} L ${points.at(-1).x},${height - padding} L ${points[0].x},${height - padding} Z`;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="dashboard-area-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padding - ratio * (height - padding * 2);
          return (
            <g key={ratio}>
              <line x1={padding} x2={width - padding} y1={y} y2={y} stroke="#EEF2F7" />
              <text x={padding - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#94A3B8">
                {Math.round(ratio * max)}
              </text>
            </g>
          );
        })}
        <path d={area} fill="url(#dashboard-area-gradient)" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <g key={point.date}>
            <rect
              x={point.x - step / 2}
              y={0}
              width={step}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHover(index)}
            />
            {hover === index && (
              <>
                <line x1={point.x} x2={point.x} y1={padding} y2={height - padding} stroke={color} strokeDasharray="3 3" />
                <circle cx={point.x} cy={point.y} r="4" fill={color} stroke="white" strokeWidth="2" />
              </>
            )}
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] font-bold px-2 py-1 rounded-lg">
          {data[hover].label}: {data[hover].value}
        </div>
      )}
    </div>
  );
}

function EngagementChart({ data }) {
  const [hover, setHover] = useState(null);
  if (!data.length) return <p className="text-xs text-gray-400 text-center py-8">No engagement yet.</p>;
  const width = 640;
  const height = 160;
  const padding = 24;
  const max = Math.max(...data.map((item) => item.total), 1);
  const barWidth = Math.max(2, (width - padding * 2) / data.length - 2);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" onMouseLeave={() => setHover(null)}>
        {data.map((item, index) => {
          const x = padding + index * (barWidth + 2);
          const scale = (height - padding * 2) / max;
          return (
            <g key={item.date} onMouseEnter={() => setHover(index)}>
              <rect x={x} y={height - padding - item.likes * scale} width={barWidth} height={item.likes * scale} fill="#00A3FF" />
              <rect x={x} y={height - padding - (item.likes + item.comments) * scale} width={barWidth} height={item.comments * scale} fill="#10B981" />
              <rect x={x} y={height - padding - (item.likes + item.comments + item.shares) * scale} width={barWidth} height={item.shares * scale} fill="#8B5CF6" />
              <rect x={x} y={height - padding - item.total * scale} width={barWidth} height={item.saves * scale} fill="#F59E0B" />
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-3 justify-center mt-2 text-[10px] font-bold">
        {[
          ['Likes', '#00A3FF'],
          ['Comments', '#10B981'],
          ['Shares', '#8B5CF6'],
          ['Saves', '#F59E0B'],
        ].map(([label, color]) => (
          <span key={label} className="flex items-center gap-1 text-gray-600">
            <span className="w-2 h-2 rounded-sm" style={{ background: color }} /> {label}
          </span>
        ))}
      </div>
      {hover !== null && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] font-bold px-3 py-2 rounded-lg">
          {data[hover].label}: {data[hover].likes}L · {data[hover].comments}C · {data[hover].shares}S · {data[hover].saves}B
        </div>
      )}
    </div>
  );
}

function Bars({ data, color }) {
  if (!data.length) return <p className="text-xs text-gray-400 text-center py-8">No data yet.</p>;
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <div className="space-y-2">
      {data.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-700 w-28 truncate">{item.label}</span>
          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{
              width: `${(item.value / max) * 100}%`,
              background: `linear-gradient(90deg, ${color}, ${color}dd)`,
            }} />
          </div>
          <span className="text-xs font-bold w-8 text-right">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

function PlanBreakdown({ data }) {
  const colors = { free: '#94A3B8', plus: '#00A3FF', premium: '#8B5CF6' };
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total) return <p className="text-xs text-gray-400 text-center py-8">No followers yet.</p>;
  return (
    <div className="space-y-3">
      {data.map((item) => {
        const percent = Math.round((item.value / total) * 100);
        return (
          <div key={item.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-bold capitalize">{item.label}</span>
              <span>{item.value} ({percent}%)</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${percent}%`, background: colors[item.label] || '#00A3FF' }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
