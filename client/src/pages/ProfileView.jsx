// client/src/pages/ProfileView.jsx
import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mail, MapPin, Calendar, GraduationCap, Globe, Building2,
  Code2, ArrowLeft,
  UserPlus, UserCheck, Users, Loader2, ShieldBan, Star, Briefcase,
  MessageCircle, Gavel, Handshake, Crown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import PostCard from '../components/PostCard';
import RatingWidget from '../components/RatingWidget';
import NameWithBadge from '../components/NameWithBadge';
import { profileUrl } from '../lib/profileUrl';

/* ---------- inline brand icons ---------- */
const Linkedin = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
  </svg>
);

const Github = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.34-1.27-1.7-1.27-1.7-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.69 1.24 3.34.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.27-5.24-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.02 0 0 .96-.31 3.15 1.17a10.94 10.94 0 0 1 5.74 0c2.18-1.48 3.14-1.17 3.14-1.17.62 1.57.23 2.73.11 3.02.74.8 1.18 1.82 1.18 3.07 0 4.4-2.69 5.36-5.25 5.65.41.36.78 1.07.78 2.16v3.21c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
  </svg>
);

const fadeInUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } };
const staggerContainer = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

export default function ProfileView() {
  const { identifier: routeIdentifier, id: legacyId } = useParams();
  const identifier = routeIdentifier || legacyId;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user: currentUser } = useAuth();
  const viewerId = String(currentUser?._id || currentUser?.id || '');
  const currentUsername = currentUser?.username;
  const token = localStorage.getItem('nexora_token');

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFollowing, setIsFollowing] = useState(false); // I follow them
  const [isFollower, setIsFollower] = useState(false);   // they follow me
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [mutuals, setMutuals] = useState([]);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [ratingsData, setRatingsData] = useState({ summary: { average: 0, count: 0 }, ratings: [] });
  const [judgeInviting, setJudgeInviting] = useState(false);
  const [judgeMessage, setJudgeMessage] = useState('');
  const reviewsRef = useRef(null);
  const resolvedProfileRef = useRef(null);

  const scrollToReviews = () => {
    reviewsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const applyRelationship = useCallback((res) => {
    const rel = res?.relationship || 'None';
    const following =
      typeof res?.isFollowing === 'boolean'
        ? res.isFollowing
        : ['Following', 'Companion'].includes(rel);
    const follower =
      typeof res?.isFollower === 'boolean'
        ? res.isFollower
        : ['Follower', 'Companion'].includes(rel);
    setIsFollowing(following);
    setIsFollower(follower);
  }, []);

  const fetchProfile = useCallback(async (isCurrent = () => true) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.getUserProfile(identifier, token);
      const resolvedUser = res?.user;
      if (!isCurrent()) return;
      if (!resolvedUser) throw new Error('User not found');
      resolvedProfileRef.current = {
        id: String(resolvedUser._id || ''),
        username: resolvedUser.username?.trim() || null,
        viewerId,
      };
      const looksLikeObjectId = /^[a-f0-9]{24}$/i.test(identifier);
      if (looksLikeObjectId && resolvedUser?.username) {
        navigate(`/profile/${encodeURIComponent(resolvedUser.username)}`, { replace: true });
      }
      setProfile(resolvedUser);
      applyRelationship(res);
      setIsBlocked(!!res.isBlockedByMe);
      setMutuals(res.mutualFriends || []);
      if (Array.isArray(res.posts)) {
        setPosts(res.posts);
        setPostsLoading(false);
      }
    } catch (err) {
      if (isCurrent()) setError(err.message || 'Failed to load profile');
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [identifier, token, navigate, applyRelationship, viewerId]);

  const fetchPosts = useCallback(async (isCurrent = () => true) => {
    try {
      setPostsLoading(true);
      const data = await api.getUserPosts(identifier, token);
      if (isCurrent()) setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      if (isCurrent()) console.error('Failed to load posts:', err);
    } finally {
      if (isCurrent()) setPostsLoading(false);
    }
  }, [identifier, token]);

  useEffect(() => {
    if (!identifier || !viewerId) return;
    if (
      String(identifier) === viewerId ||
      (currentUsername && String(identifier).toLowerCase() === String(currentUsername).toLowerCase())
    ) {
      navigate('/profile', { replace: true });
      return;
    }

    const resolvedProfile = resolvedProfileRef.current;
    const normalizedIdentifier = String(identifier).toLowerCase();
    const isSameResolvedProfile =
      resolvedProfile?.viewerId === viewerId &&
      ((resolvedProfile.id && normalizedIdentifier === resolvedProfile.id.toLowerCase()) ||
        (resolvedProfile.username &&
          normalizedIdentifier === resolvedProfile.username.toLowerCase()));
    if (isSameResolvedProfile) return;

    let active = true;
    // Reset state for the new profile so we don't show the previous user's
    // follow state while the fetch is in flight.
    setIsFollowing(false);
    setIsFollower(false);
    setIsBlocked(false);
    setProfile(null);
    setLoading(true);
    setPosts([]);
    setMutuals([]);
    setRatingsData({ summary: { average: 0, count: 0 }, ratings: [] });

    fetchProfile(() => active);
    fetchPosts(() => active);
    return () => {
      active = false;
    };
  }, [identifier, viewerId, currentUsername, navigate, fetchProfile, fetchPosts]);

  // Ratings — fetch by the resolved profile._id (which is always an ObjectId)
  useEffect(() => {
    const uid = profile?._id;
    if (!uid || !token) return;
    let cancelled = false;
    api.getUserRatings(uid, token)
      .then((response) => {
        if (!cancelled) setRatingsData(response || { summary: { average: 0, count: 0 }, ratings: [] });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [profile?._id, token]);

  useEffect(() => {
    if (!profile?._id || !token) return;
    api.recordProfileView(profile._id, { source: 'profile_link' }, token)
      .catch(() => {});
  }, [profile?._id, token]);

  const handleFollowToggle = async () => {
    if (followBusy) return;
    const targetId = String(profile?._id || identifier);
    setFollowBusy(true);

    // Optimistic: flip isFollowing only; isFollower is controlled by the other side
    const prevFollowing = isFollowing;
    const prevFollower = isFollower;
    setIsFollowing(!prevFollowing);

    try {
      await api.toggleFollow(targetId, token);
      // Re-fetch to get the authoritative relationship
      const res = await api.getUserProfile(identifier, token);
      if (res?.user) {
        setProfile(res.user);
        applyRelationship(res);
      }
    } catch (err) {
      setIsFollowing(prevFollowing);
      setIsFollower(prevFollower);
      alert(err?.message || 'Error toggling follow');
    } finally {
      setFollowBusy(false);
    }
  };

  const handleBlockToggle = async () => {
    const targetId = String(profile?._id || identifier);
    if (!isBlocked && !window.confirm(`Block ${profile.name}? They will no longer be able to message you.`)) {
      return;
    }
    setBlockBusy(true);
    try {
      if (isBlocked) {
        await api.unblockUser(targetId, token);
        setIsBlocked(false);
        fetchProfile();
      } else {
        await api.blockUser(targetId, token);
        setIsBlocked(true);
        setIsFollowing(false);
        setIsFollower(false);
        setPosts([]);
        setMutuals([]);
      }
    } catch (err) {
      alert(err?.message || 'Could not update the block setting');
    } finally {
      setBlockBusy(false);
    }
  };

  const handlePostUpdate = (updated) => {
    setPosts((prev) => prev.map((post) => (post._id === updated._id ? { ...post, ...updated } : post)));
  };

  const handlePostDelete = (postId) => {
    setPosts((prev) => prev.filter((post) => String(post._id) !== String(postId)));
  };

  const handleInviteJudge = async () => {
    const eventId = searchParams.get('fromJudgeInvite');
    if (!eventId) return;
    setJudgeInviting(true);
    setJudgeMessage('');
    try {
      await api.inviteJudge(eventId, String(profile?._id || identifier), token);
      setJudgeMessage('Judge invitation sent.');
    } catch (err) {
      setJudgeMessage(err.message || 'Could not send judge invitation.');
    } finally {
      setJudgeInviting(false);
    }
  };

  // ---- Follow button state ----
  // none follows      → Follow
  // I follow them only → Following
  // they follow me only → Follow Back
  // both follow        → Companions
  const isMutual = isFollowing && isFollower;
  const followButton = isMutual
    ? { label: 'Companions', icon: Handshake, cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' }
    : isFollowing
      ? { label: 'Following', icon: UserCheck, cls: 'bg-white text-gray-700 border border-gray-200' }
      : isFollower
        ? { label: 'Follow Back', icon: UserPlus, cls: 'bg-[#00A3FF] text-white shadow-md hover:bg-blue-600' }
        : { label: 'Follow', icon: UserPlus, cls: 'bg-[#00A3FF] text-white shadow-md hover:bg-blue-600' };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FE]">
        <div className="w-8 h-8 border-4 border-[#00A3FF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (error) {
    return <div className="min-h-screen flex items-center justify-center text-red-500 font-bold bg-[#F4F7FE]">{error}</div>;
  }
  if (!profile) return null;
  if (isBlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FE] p-4">
        <div className="w-full max-w-sm rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm">
          <ShieldBan size={28} className="mx-auto mb-3 text-[#00A3FF]" />
          <p className="mb-4 text-sm font-medium text-gray-700">
            You blocked {profile.name}. Their profile and posts are hidden.
          </p>
          <button
            type="button"
            onClick={handleBlockToggle}
            disabled={blockBusy}
            className="rounded-xl bg-[#00A3FF] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {blockBusy ? 'Updating…' : 'Unblock'}
          </button>
        </div>
      </div>
    );
  }

  const FollowBtnIcon = followButton.icon;

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-20 font-sans">

      {/* ============ BANNER ============ */}
      <div className="relative w-full h-40 sm:h-56 lg:h-64 bg-gradient-to-br from-[#031A4A] via-[#0A1C4F] to-[#003B99] overflow-hidden">
        {profile.bannerUrl && (
          <img src={profile.bannerUrl} alt="Profile banner" className="absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
        {!profile.bannerUrl && (
          <div className="absolute top-4 right-0 w-40 h-40 sm:w-56 sm:h-56 opacity-20 pointer-events-none">
            <img src="/logo.png" alt="" className="w-full h-full object-contain filter blur-[2px] scale-150 translate-x-10" />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-4">
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white hover:bg-black/60 transition"
          >
            <ArrowLeft size={18} />
          </button>
        </div>
      </div>

      {/* ============ PROFILE HEADER CARD ============ */}
      <div className="max-w-6xl mx-auto px-4 -mt-12 sm:-mt-14 relative z-10">
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-gray-100 p-4 sm:p-6">

          <div className="flex items-start gap-3 sm:gap-4">
            <div className="shrink-0 flex flex-col items-center">
              <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-full border-4 border-white bg-[#E6F0FF] shadow-lg overflow-hidden -mt-2 sm:-mt-4">
                <img
                  src={profile.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.name}&backgroundColor=E6F0FF`}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mt-2 flex items-center gap-1 text-center">
                <div className="flex flex-col items-center">
                  <span className="text-gray-900 font-bold text-sm sm:text-base leading-none">
                    {profile.followers?.length || 0}
                  </span>
                  <span className="text-[7px] sm:text-[8px] uppercase tracking-wider mt-0.5">Followers</span>
                </div>
                <div className="w-px h-5 bg-gray-200" />
                <div className="flex flex-col items-center">
                  <span className="text-gray-900 font-bold text-sm sm:text-base leading-none">
                    {profile.following?.length || 0}
                  </span>
                  <span className="text-[7px] sm:text-[8px] uppercase tracking-wider mt-0.5">Following</span>
                </div>
              </div>
            </div>

            <div className="flex-1 min-w-0 pb-1">
              <h1 className="text-base sm:text-2xl font-bold text-gray-900 flex items-center gap-1.5 min-w-0">
                <NameWithBadge
                  name={profile.name}
                  plan={profile.plan}
                  className="font-bold"
                />
              </h1>

              {/* Username — only rendered when the user has set one */}
              {profile.username && (
                <p className="text-gray-500 text-xs sm:text-sm font-semibold mt-0.5 truncate">
                  @{profile.username}
                </p>
              )}

              <p className="text-[#00A3FF] text-xs sm:text-sm font-semibold mt-0.5 truncate">
                {profile.occupation || 'Nexora Member'}{profile.company ? ` • ${profile.company}` : ''}
              </p>

              <button
                type="button"
                onClick={scrollToReviews}
                title="View reviews"
                className="flex items-center gap-1.5 mt-1 hover:opacity-80 transition"
              >
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={13}
                      className={n <= Math.round(ratingsData.summary.average || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}
                    />
                  ))}
                </div>
                <span className="text-gray-900 text-xs font-bold">{ratingsData.summary.average || 0}</span>
                <span className="text-gray-500 text-[10px]">({ratingsData.summary.count || 0} reviews)</span>
              </button>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-gray-500 text-[11px]">
                {profile.email && (
                  <span className="flex items-center gap-1 truncate"><Mail size={12} /> {profile.email}</span>
                )}
              </div>
            </div>
          </div>

          {/* ACTION ROW */}
          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={handleFollowToggle}
              disabled={followBusy || blockBusy}
              className={`flex-1 min-w-0 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-sm font-bold transition disabled:opacity-60 ${followButton.cls}`}
            >
              {followBusy ? <Loader2 size={16} className="animate-spin shrink-0" /> : <FollowBtnIcon size={16} className="shrink-0" />}
              <span className="truncate">{followButton.label}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/messages/${String(profile?._id || identifier)}`)}
              className="flex-1 min-w-0 flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 transition"
            >
              <MessageCircle size={16} className="shrink-0" />
              <span className="truncate">Message</span>
            </button>

            <button
              type="button"
              onClick={handleBlockToggle}
              disabled={blockBusy}
              className="shrink-0 flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 transition disabled:opacity-50"
              aria-label={isBlocked ? 'Unblock user' : 'Block user'}
              title={isBlocked ? 'Unblock user' : 'Block user'}
            >
              <ShieldBan size={16} className="shrink-0" />
              <span className="hidden sm:inline">
                {blockBusy ? '…' : isBlocked ? 'Unblock' : 'Block'}
              </span>
            </button>
          </div>

          {judgeMessage && (
            <p className="mt-2 text-xs font-semibold text-indigo-700">{judgeMessage}</p>
          )}

          {profile.bio && (
            <p className="mt-4 pt-4 border-t border-gray-100 text-sm text-gray-700 leading-6 whitespace-pre-wrap break-words">
              {profile.bio}
            </p>
          )}
        </div>
      </div>

      {/* ============ MAIN CONTENT ============ */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
        className="max-w-6xl mx-auto px-4 lg:px-8 mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* LEFT column */}
        <div className="space-y-6 lg:col-span-2">
          {mutuals.length > 0 && (
            <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-3">
                <Users size={16} className="text-[#00A3FF]" />
                {mutuals.length} Mutual Friend{mutuals.length > 1 ? 's' : ''}
              </h3>
              <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1">
                {mutuals.map((m) => (
                  <button
                    key={m._id}
                    onClick={() => navigate(profileUrl(m))}
                    className="flex flex-col items-center min-w-[64px] hover:opacity-80 transition"
                  >
                    <img
                      src={m.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.name}&backgroundColor=E6F0FF`}
                      alt={m.name}
                      className="w-12 h-12 rounded-full border border-gray-200"
                    />
                    <span className="text-[10px] font-medium text-gray-600 truncate w-16 text-center mt-1">
                      {m.name.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Personal Info */}
          <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Personal Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-xs text-gray-400 font-bold uppercase tracking-wider">Full Name</label>
                <p className="text-sm font-medium text-gray-800 mt-1">{profile.name}</p>
              </div>
              <div>
                <label className="text-xs text-gray-400 font-bold uppercase tracking-wider">Gender</label>
                <p className="text-sm font-medium text-gray-800 mt-1">{profile.gender || 'Not provided'}</p>
              </div>
              <div>
                <label className="text-xs text-gray-400 font-bold uppercase tracking-wider">Date of Birth</label>
                <p className="text-sm font-medium text-gray-800 mt-1 flex items-center gap-1.5">
                  <Calendar size={14} className="text-gray-400" />
                  {profile.dob ? new Date(profile.dob).toLocaleDateString() : 'Not provided'}
                </p>
              </div>
              {profile.hometown && (
                <div>
                  <label className="text-xs text-gray-400 font-bold uppercase tracking-wider">Hometown</label>
                  <p className="text-sm font-medium text-gray-800 mt-1">{profile.hometown}</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Professional Details */}
          <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Professional Details
            </h2>
            <div className="space-y-4">
              {Array.isArray(profile.educations) && profile.educations.length > 0 ? (
                profile.educations.map((education, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                      <GraduationCap size={20} className="text-blue-600" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">
                        {education.level}{education.field ? ` — ${education.field}` : ''}
                      </h4>
                      <p className="text-xs text-gray-500">{education.institution}</p>
                      {(education.startYear || education.endYear) && (
                        <p className="text-[11px] text-gray-400">
                          {education.startYear}
                          {education.startYear && (education.currentlyStudying || education.endYear) ? ' – ' : ''}
                          {education.currentlyStudying ? 'Present' : education.endYear}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                    <GraduationCap size={20} className="text-blue-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">{profile.education || 'Not provided'}</h4>
                    <p className="text-xs text-gray-500">Highest Education</p>
                  </div>
                </div>
              )}

              {profile.company && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                    <Building2 size={20} className="text-purple-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">{profile.company}</h4>
                    <p className="text-xs text-gray-500">Company</p>
                  </div>
                </div>
              )}

              {profile.website && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                    <Globe size={20} className="text-green-600" />
                  </div>
                  <div>
                    <a
                      href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold text-[#00A3FF] hover:underline"
                    >
                      {profile.website}
                    </a>
                    <p className="text-xs text-gray-500">Website</p>
                  </div>
                </div>
              )}

              {profile.linkedinUrl && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                    <Linkedin size={20} className="text-[#0A66C2]" />
                  </div>
                  <div>
                    <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-[#00A3FF] hover:underline">
                      LinkedIn Profile
                    </a>
                    <p className="text-xs text-gray-500">Professional Network</p>
                  </div>
                </div>
              )}

              {profile.githubUrl && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center shrink-0">
                    <Github size={20} className="text-gray-800" />
                  </div>
                  <div>
                    <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-[#00A3FF] hover:underline">
                      GitHub Profile
                    </a>
                    <p className="text-xs text-gray-500">Code Repository</p>
                  </div>
                </div>
              )}

              {Array.isArray(profile.experiences) && profile.experiences.map((experience, index) => (
                <div key={index} className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                    <Briefcase size={20} className="text-amber-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">{experience.title}</h4>
                    <p className="text-xs text-gray-500">
                      {experience.company}{experience.location ? ` • ${experience.location}` : ''}
                    </p>
                    {(experience.startDate || experience.endDate) && (
                      <p className="text-[11px] text-gray-400">
                        {experience.startDate}
                        {experience.startDate && (experience.current || experience.endDate) ? ' – ' : ''}
                        {experience.current ? 'Present' : experience.endDate}
                      </p>
                    )}
                    {experience.description && (
                      <p className="mt-1 text-xs text-gray-600 whitespace-pre-wrap">{experience.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {Array.isArray(profile.skills) && profile.skills.length > 0 && (
            <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, i) => (
                  <span key={i} className="bg-[#E6F0FF] text-[#0055FF] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                    <Code2 size={12} /> {skill}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {Array.isArray(profile.hobbies) && profile.hobbies.length > 0 && (
            <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Hobbies
              </h2>
              <div className="flex flex-wrap gap-2">
                {profile.hobbies.map((hobby, index) => (
                  <span key={index} className="bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg text-xs font-bold">
                    {hobby}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {Array.isArray(profile.socialLinks) && profile.socialLinks.length > 0 && (
            <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Social Links
              </h2>
              <div className="flex flex-wrap gap-2">
                {profile.socialLinks.map((link, index) => link.url && (
                  <a
                    key={index}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#00A3FF] bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100"
                  >
                    {link.platform || 'Link'}
                  </a>
                ))}
              </div>
            </motion.div>
          )}

          <motion.div ref={reviewsRef} variants={fadeInUp} className="scroll-mt-24 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Star size={18} className="text-amber-400 fill-amber-400" /> Ratings &amp; Reviews
            </h2>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((number) => (
                  <Star
                    key={number}
                    size={18}
                    className={number <= Math.round(ratingsData.summary.average || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}
                  />
                ))}
              </div>
              <p className="text-sm font-bold text-gray-900">{ratingsData.summary.average || 0}</p>
              <p className="text-xs text-gray-500">({ratingsData.summary.count || 0} reviews)</p>
            </div>
            {ratingsData.ratings.length === 0 ? (
              <p className="text-xs text-gray-400 italic">No reviews yet.</p>
            ) : (
              <div className="space-y-3">
                {ratingsData.ratings.map((rating) => (
                  <div key={rating._id} className="border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1">
                      <img
                        src={rating.rater?.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(rating.rater?.name || 'User')}`}
                        alt=""
                        className="w-8 h-8 rounded-full border border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => navigate(profileUrl(rating.rater))}
                        className="truncate text-xs font-bold text-gray-800 hover:text-[#00A3FF]"
                      >
                        {rating.rater?.name || 'User'}
                      </button>
                      <div className="ml-auto flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((number) => (
                          <Star
                            key={number}
                            size={11}
                            className={number <= rating.stars ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}
                          />
                        ))}
                      </div>
                    </div>
                    {rating.review && <p className="pl-10 text-xs text-gray-600 whitespace-pre-wrap">{rating.review}</p>}
                    {rating.createdAt && (
                      <p className="pl-10 mt-1 text-[10px] text-gray-400">
                        {new Date(rating.createdAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block" /> Posts
            </h2>
            {postsLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="animate-spin text-[#00A3FF]" />
              </div>
            ) : posts.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-sm text-gray-500">No posts to show.</p>
                <p className="text-xs text-gray-400 mt-1">Only public (and companion-only) posts are visible here.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    currentUser={currentUser}
                    token={token}
                    onUpdate={handlePostUpdate}
                    onDelete={handlePostDelete}
                  />
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* RIGHT column */}
        <div className="space-y-6">
          <RatingWidget
            userId={profile._id}
            token={token}
            canRate={Boolean(token && String(currentUser?.id || currentUser?._id) !== String(profile._id))}
          />
          <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <MapPin size={18} className="text-[#00A3FF]" /> Location
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">{profile.address || 'Location not provided'}</p>
            {profile.hometown && (
              <p className="mt-2 text-xs text-gray-500">
                Hometown: <span className="font-semibold text-gray-700">{profile.hometown}</span>
              </p>
            )}
          </motion.div>
          <motion.div variants={fadeInUp} className="bg-gradient-to-br from-[#031A4A] to-[#003B99] rounded-2xl p-6 shadow-lg text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
            <h3 className="font-bold text-lg mb-1 relative z-10">Member Since</h3>
            <p className="text-blue-200 text-sm relative z-10">
              {profile.createdAt
                ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                : 'Recently'}
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}