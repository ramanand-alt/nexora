import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Users, Building2, FileText, CheckCircle, MessageSquare,
  ShieldAlert, TrendingUp, Heart, MessageCircle, Share2, Activity,
  ArrowRight, Loader2, AlertCircle, Star, Bug, Lightbulb,
  Briefcase, Calendar
} from 'lucide-react';
import API from '../lib/api';
import { GaugeChart, TradingChart } from '../components/Charts';

export default function Overview() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get('/manage/stats')
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-[#00A3FF]" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center gap-2">
        <AlertCircle size={20} /> {error}
      </div>
    );
  }

  if (!stats) return null;

  // --- KPI Cards ---
  const kpis = [
    { title: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', link: '/dashboard/users' },
    { title: 'Businesses', value: stats.totalBusinesses, icon: Building2, color: 'text-purple-600', bg: 'bg-purple-50', link: '/dashboard/businesses' },
    { title: 'Pending Verif.', value: stats.pendingBusinesses, icon: CheckCircle, color: 'text-amber-600', bg: 'bg-amber-50', link: '/dashboard/businesses' },
    { title: 'Jobs', value: stats.totalJobs ?? 0, icon: Briefcase, color: 'text-indigo-600', bg: 'bg-indigo-50', link: '/dashboard/opportunities?tab=jobs' },
    { title: 'Internships', value: stats.totalInternships ?? 0, icon: Briefcase, color: 'text-cyan-600', bg: 'bg-cyan-50', link: '/dashboard/opportunities?tab=internships' },
    { title: 'Events', value: stats.totalEvents ?? 0, icon: Calendar, color: 'text-orange-600', bg: 'bg-orange-50', link: '/dashboard/opportunities?tab=events' },
    { title: 'Total Posts', value: stats.totalPosts, icon: FileText, color: 'text-green-600', bg: 'bg-green-50', link: '/dashboard/users' },
    { title: 'Feedback', value: stats.totalFeedback, icon: MessageSquare, color: 'text-pink-600', bg: 'bg-pink-50', link: '/dashboard/feedback' },
    { title: 'Blocked Users', value: stats.blockedUsers, icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50', link: '/dashboard/users' },
  ];

  // --- Engagement ---
  const engagement = [
    { label: 'Likes', value: stats.totalLikes, icon: Heart, color: 'text-red-500' },
    { label: 'Comments', value: stats.totalComments, icon: MessageCircle, color: 'text-blue-500' },
    { label: 'Shares', value: stats.totalShares, icon: Share2, color: 'text-green-500' },
  ];
  const userGrowth = stats.userGrowth || [];
  const newUsers = userGrowth.reduce((total, day) => total + day.daily, 0);
  const dailyAverage = Math.round(newUsers / (userGrowth.length || 30));
  const peakDay = Math.max(...userGrowth.map((day) => day.daily), 0);
  const growthTone = stats.growthDirection === 'down' ? 'text-red-400 bg-red-400/10 border-red-400/20' : 'text-green-400 bg-green-400/10 border-green-400/20';
  const growthDirectionLabel = stats.growthDirection === 'up'
    ? 'Growing'
    : stats.growthDirection === 'down'
      ? 'Declining'
      : 'Stable';

  // --- Feedback meta ---
  const getFeedbackTypeMeta = (type) => {
    const meta = {
      bug:     { label: 'Bug',      icon: Bug,          color: 'text-red-500', bg: 'bg-red-50' },
      feature: { label: 'Feature',  icon: Lightbulb,    color: 'text-amber-500', bg: 'bg-amber-50' },
      review:  { label: 'Review',   icon: Star,         color: 'text-purple-500', bg: 'bg-purple-50' },
      general: { label: 'General',  icon: MessageSquare,color: 'text-blue-500', bg: 'bg-blue-50' },
    };
    return meta[type] || meta.general;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Command Center</h1>
          <p className="text-sm text-gray-500 mt-1">Overview of your entire Nexora platform.</p>
        </div>
        <div className="text-xs text-gray-400 font-medium">
          Live data · Auto-refreshes on load
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 lg:gap-4">
        {kpis.map((card, i) => (
          <Link
            key={i}
            to={card.link}
            className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:border-[#00A3FF]/30 transition group"
          >
            <div className={`w-10 h-10 rounded-xl ${card.bg} ${card.color} flex items-center justify-center mb-3 group-hover:scale-110 transition`}>
              <card.icon size={18} />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900 leading-none">{card.value}</h2>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mt-1">{card.title}</p>
          </Link>
        ))}
      </div>

      {/* Actionable Alerts */}
      {(stats.pendingBusinesses > 0 || stats.newFeedback > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.pendingBusinesses > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <AlertCircle size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-amber-900">
                  {stats.pendingBusinesses} pending verification{stats.pendingBusinesses > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-amber-700">Review businesses waiting for approval.</p>
              </div>
              <button
                onClick={() => navigate('/dashboard/businesses')}
                className="text-xs font-bold text-amber-700 bg-white border border-amber-200 px-3 py-1.5 rounded-lg hover:bg-amber-100 shrink-0"
              >
                Review
              </button>
            </div>
          )}

          {stats.newFeedback > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <MessageSquare size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-blue-900">
                  {stats.newFeedback} new feedback{stats.newFeedback > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-blue-700">Users are waiting for a response.</p>
              </div>
              <button
                onClick={() => navigate('/dashboard/feedback')}
                className="text-xs font-bold text-blue-700 bg-white border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-100 shrink-0"
              >
                View
              </button>
            </div>
          )}
        </div>
      )}

      {/* Analytics & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-[#00A3FF] to-[#0055FF]" />
          <h2 className="mb-6 flex w-full items-center gap-2 text-sm font-bold text-gray-900">
            <Activity size={16} className="text-[#00A3FF]" /> Profile Health
          </h2>
          <GaugeChart
            value={stats.avgProfileCompletion || 0}
            max={100}
            color="#00A3FF"
            label="Profile Complete"
            subLabel="Average across all users"
          />
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-2 flex w-full items-center gap-2 text-sm font-bold text-gray-900">
            <Star size={16} className="text-amber-500" /> Platform Performance
          </h2>
          <GaugeChart
            value={stats.avgRating || 0}
            max={5}
            color="#F59E0B"
            label="App Rating"
            subLabel={`Based on ${stats.totalRatings || 0} reviews`}
          />
        </div>

        <div className="flex flex-col justify-center space-y-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-900">
            <TrendingUp size={16} className="text-[#00A3FF]" /> Platform Activity
          </h2>
          <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
            <span className="text-xs font-bold text-gray-600">Verified Businesses</span>
            <span className="text-lg font-extrabold text-green-600">{stats.verifiedBusinesses}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
            <span className="text-xs font-bold text-gray-600">Pending Verifications</span>
            <span className="text-lg font-extrabold text-amber-600">{stats.pendingBusinesses}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
            <span className="text-xs font-bold text-gray-600">Total Interactions</span>
            <span className="text-lg font-extrabold text-[#00A3FF]">
              {stats.totalLikes + stats.totalComments}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-[#1F2937] bg-[#0B1120] shadow-xl">
        <div className="p-6">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">User Growth Analytics</h2>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-gray-500">
                Nexora Admin / Platform Performance
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row">
              <span className={`rounded border px-2 py-1 text-xs font-bold ${growthTone}`}>
                {stats.growthRate == null
                  ? (newUsers ? 'New growth' : 'No prior data')
                  : `${stats.growthRate > 0 ? '+' : ''}${stats.growthRate}%`}
              </span>
              <span className="rounded-lg border border-green-400/20 bg-green-400/10 px-3 py-1.5 text-xs font-bold text-green-400">
                LAST 30 DAYS
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-8 lg:flex-row">
            <div className="w-full shrink-0 space-y-6 lg:w-64">
              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">Total Registered Users</p>
                <h3 className="text-3xl font-extrabold text-white">{stats.totalUsers?.toLocaleString()}</h3>
                <p className="mt-1 text-xs font-medium text-gray-400">Registered user total</p>
              </div>

              <div className="h-px w-full bg-[#1F2937]" />

              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">New Users</p>
                <h3 className="text-2xl font-extrabold text-green-400">+{newUsers.toLocaleString()}</h3>
                <p className="mt-1 text-xs font-medium text-gray-400">Registrations this period</p>
              </div>

              <div className="h-px w-full bg-[#1F2937]" />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">Daily Avg</p>
                  <h3 className="text-xl font-extrabold text-white">{dailyAverage}</h3>
                </div>
                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">Peak Day</p>
                  <h3 className="text-xl font-extrabold text-white">{peakDay}</h3>
                </div>
              </div>

              <div className="h-px w-full bg-[#1F2937]" />

              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">Growth Direction</p>
                <h3 className={`flex items-center gap-1 text-lg font-extrabold ${stats.growthDirection === 'down' ? 'text-red-400' : 'text-green-400'}`}>
                  <TrendingUp size={16} /> {growthDirectionLabel}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-gray-400">Compared with the prior 30-day period</p>
              </div>
            </div>

            <div className="min-w-0 w-full flex-1">
              <div className="mb-2 flex items-end justify-between">
                <h3 className="text-sm font-bold text-white">Cumulative user growth</h3>
                <span className="rounded bg-[#374151] px-3 py-1 text-[10px] font-bold text-white">30D</span>
              </div>
              <TradingChart data={userGrowth} />
              <div className="mt-2 flex items-center justify-between px-2 text-[10px] font-bold text-gray-500">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-green-500" /> Total registered users
                </div>
                <div>Daily registration volume</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {engagement.map((item) => (
          <div key={item.label} className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 ${item.color}`}>
                <item.icon size={20} />
              </div>
              <span className="text-sm font-bold text-gray-700">{item.label === 'Likes' ? 'Total Likes' : item.label}</span>
            </div>
            <span className="text-2xl font-extrabold text-gray-900">{item.value}</span>
          </div>
        ))}
      </div>

      {/* Three-column: Feedback, Users, Businesses */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Latest Feedback */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 pt-5 pb-3 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <MessageSquare size={16} className="text-[#00A3FF]" /> Latest Feedback
            </h2>
            <button onClick={() => navigate('/dashboard/feedback')} className="text-xs font-bold text-[#00A3FF] hover:underline">
              View All
            </button>
          </div>
          <div className="divide-y divide-gray-50">
            {stats.recentFeedback?.length === 0 ? (
              <p className="p-5 text-center text-gray-400 text-xs italic">No feedback yet.</p>
            ) : (
              stats.recentFeedback?.map((f) => {
                const meta = getFeedbackTypeMeta(f.type);
                const Icon = meta.icon;
                return (
                  <div key={f._id} className="px-4 py-3 flex items-start gap-2">
                    <div className={`w-8 h-8 rounded-lg ${meta.bg} ${meta.color} flex items-center justify-center shrink-0`}>
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-gray-900 truncate">{f.title}</p>
                      <p className="text-[10px] text-gray-500 truncate">{f.user?.name || 'User'}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${meta.bg} ${meta.color}`}>{meta.label}</span>
                        <span className="text-[9px] text-gray-400">{new Date(f.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Users */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 pt-5 pb-3 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Users size={16} className="text-[#00A3FF]" /> Recent Users
            </h2>
            <button onClick={() => navigate('/dashboard/users')} className="text-xs font-bold text-[#00A3FF] hover:underline">
              View All
            </button>
          </div>
          <div className="divide-y divide-gray-50">
            {stats.recentUsers?.length === 0 ? (
              <p className="p-5 text-center text-gray-400 text-xs italic">No users yet.</p>
            ) : (
              stats.recentUsers?.map((u) => (
                <Link key={u._id} to={`/dashboard/users/${u._id}`} className="px-4 py-3 flex items-center gap-3 hover:bg-gray-50 transition">
                  <img
                    src={u.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.name}`}
                    alt={u.name}
                    className="w-8 h-8 rounded-full border border-gray-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-gray-900 truncate">{u.name}</p>
                    <p className="text-[10px] text-gray-500 truncate">{u.email}</p>
                  </div>
                  <ArrowRight size={14} className="text-gray-300 shrink-0" />
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Businesses */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 pt-5 pb-3 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Building2 size={16} className="text-[#00A3FF]" /> Recent Businesses
            </h2>
            <button onClick={() => navigate('/dashboard/businesses')} className="text-xs font-bold text-[#00A3FF] hover:underline">
              View All
            </button>
          </div>
          <div className="divide-y divide-gray-50">
            {stats.recentBusinesses?.length === 0 ? (
              <p className="p-5 text-center text-gray-400 text-xs italic">No businesses yet.</p>
            ) : (
              stats.recentBusinesses?.map((b) => (
                <Link key={b._id} to={`/dashboard/businesses/${b._id}`} className="px-4 py-3 flex items-center gap-3 hover:bg-gray-50 transition">
                  <div className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                    {b.logoUrl ? (
                      <img src={b.logoUrl} alt={b.brandName} className="w-full h-full object-cover" />
                    ) : (
                      <Building2 size={14} className="text-gray-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-gray-900 truncate">{b.brandName || b.legalName}</p>
                    <p className="text-[10px] text-gray-500 truncate">{b.applicationId}</p>
                  </div>
                  <span className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                    b.status === 'Verified' ? 'bg-green-50 text-green-700' :
                    b.status === 'Rejected' ? 'bg-red-50 text-red-700' :
                    'bg-amber-50 text-amber-700'
                  }`}>
                    {b.status}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-br from-[#031A4A] to-[#003B99] rounded-2xl p-5 text-white">
        <h2 className="text-sm font-bold mb-3 flex items-center gap-2">
          <TrendingUp size={16} className="text-[#00A3FF]" /> Quick Actions
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <button
            onClick={() => navigate('/dashboard/users')}
            className="bg-white/10 border border-white/20 rounded-xl p-3 text-left hover:bg-white/20 transition"
          >
            <Users size={18} className="text-[#00A3FF] mb-1.5" />
            <p className="text-xs font-bold">Manage Users</p>
          </button>
          <button
            onClick={() => navigate('/dashboard/businesses')}
            className="bg-white/10 border border-white/20 rounded-xl p-3 text-left hover:bg-white/20 transition"
          >
            <Building2 size={18} className="text-[#00A3FF] mb-1.5" />
            <p className="text-xs font-bold">Verify Businesses</p>
          </button>
          <button
            onClick={() => navigate('/dashboard/feedback')}
            className="bg-white/10 border border-white/20 rounded-xl p-3 text-left hover:bg-white/20 transition"
          >
            <MessageSquare size={18} className="text-[#00A3FF] mb-1.5" />
            <p className="text-xs font-bold">Review Feedback</p>
          </button>
          <button
            onClick={() => navigate('/dashboard/admins')}
            className="bg-white/10 border border-white/20 rounded-xl p-3 text-left hover:bg-white/20 transition"
          >
            <ShieldAlert size={18} className="text-[#00A3FF] mb-1.5" />
            <p className="text-xs font-bold">Manage Admins</p>
          </button>
        </div>
      </div>
    </div>
  );
}