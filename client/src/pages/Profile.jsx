import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Cropper from 'react-easy-crop';
import {
  Mail, MapPin, Calendar, GraduationCap, Globe, Building2, Camera,
  ShieldCheck, Settings, Crown, Code2,
  Edit3, X, Loader2, Save, Briefcase, Link as LinkIcon,
  Eye, LayoutDashboard, User, BookmarkCheck,
  BriefcaseBusiness, Clock, CheckCircle, XCircle, Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import PostCard from '../components/PostCard';

const fadeInUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } };
const staggerContainer = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

const createCroppedImage = async (imageSrc, pixelCrop) => {
  const image = new Image();
  image.src = imageSrc;
  await new Promise((resolve) => { image.onload = resolve; });
  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
  return new Promise((resolve) => { canvas.toBlob((blob) => resolve(blob), 'image/jpeg'); });
};

export default function Profile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const token = localStorage.getItem('nexora_token');

  const [posts, setPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [loadingApplied, setLoadingApplied] = useState(false);
  const [savedError, setSavedError] = useState('');
  const [appliedError, setAppliedError] = useState('');
  const [savedLoaded, setSavedLoaded] = useState(false);
  const [appliedLoaded, setAppliedLoaded] = useState(false);
  const [tabRetry, setTabRetry] = useState(0);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [profileError, setProfileError] = useState('');
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState(() => {
    const requestedTab = searchParams.get('tab')?.toLowerCase();
    if (requestedTab === 'saved') return 'Saved';
    if (requestedTab === 'applied') return 'Applied';
    if (requestedTab === 'posts') return 'Posts';
    return 'About';
  });

  const [localUser, setLocalUser] = useState(user);
  const [formData, setFormData] = useState({});

  const [imageToCrop, setImageToCrop] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [showCropper, setShowCropper] = useState(false);

  useEffect(() => {
    if (user) {
      setLocalUser(user);
      setFormData({
        name: user.name || '', profileImageUrl: user.profileImageUrl || '', mobile: user.mobile || '',
        address: user.address || '', education: user.education || '', occupation: user.occupation || '',
        company: user.company || '', website: user.website || '', skills: user.skills ? user.skills.join(', ') : '',
        linkedinUrl: user.linkedinUrl || '', githubUrl: user.githubUrl || '', bio: user.bio || ''
      });
    }
  }, [user]);

  useEffect(() => {
    if (token && localUser?.id) {
      api.getUserPosts(localUser.id, token)
        .then(setPosts)
        .catch((err) => console.error('Failed to load posts', err))
        .finally(() => setLoadingPosts(false));
    }
  }, [token, localUser]);

  useEffect(() => {
    const requestedTab = searchParams.get('tab')?.toLowerCase();
    const nextTab = ['saved', 'applied', 'posts'].includes(requestedTab)
      ? requestedTab[0].toUpperCase() + requestedTab.slice(1)
      : 'About';
    setActiveTab(nextTab);
  }, [searchParams]);

  useEffect(() => {
    if (activeTab !== 'Saved' || !token || savedLoaded) return undefined;
    let cancelled = false;
    setLoadingSaved(true);
    setSavedError('');

    api.getMySavedPosts(token)
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Unexpected saved posts response');
        if (!cancelled) {
          setSavedPosts(data);
          setSavedLoaded(true);
        }
      })
      .catch((err) => {
        if (!cancelled) setSavedError(err.message || 'Failed to load saved posts');
      })
      .finally(() => {
        if (!cancelled) setLoadingSaved(false);
      });

    return () => { cancelled = true; };
  }, [activeTab, token, savedLoaded, tabRetry]);

  useEffect(() => {
    if (activeTab !== 'Applied' || !token || appliedLoaded) return undefined;
    let cancelled = false;
    setLoadingApplied(true);
    setAppliedError('');

    api.getMyApplications(token)
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Unexpected applications response');
        if (!cancelled) {
          setAppliedJobs(data);
          setAppliedLoaded(true);
        }
      })
      .catch((err) => {
        if (!cancelled) setAppliedError(err.message || 'Failed to load applications');
      })
      .finally(() => {
        if (!cancelled) setLoadingApplied(false);
      });

    return () => { cancelled = true; };
  }, [activeTab, token, appliedLoaded, tabRetry]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (tab === 'About') next.delete('tab');
      else next.set('tab', tab.toLowerCase());
      return next;
    }, { replace: true });
  };

  if (!localUser) return null;

  const profile = {
    ...localUser,
    gender: localUser.gender || 'Not provided',
    dob: localUser.dob ? new Date(localUser.dob).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Not provided',
    address: localUser.address || 'Not provided',
    occupation: localUser.occupation || 'Nexora Member',
    company: localUser.company || '',
    education: localUser.education || 'Not provided',
    website: localUser.website || '',
    skills: localUser.skills?.length > 0 ? localUser.skills : [],
    referralCode: localUser.referralCode || 'NEX-LOADING',
    joinedAt: localUser.createdAt ? new Date(localUser.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recently',
    followersCount: Array.isArray(localUser.followers) ? localUser.followers.length : 0,
    followingCount: Array.isArray(localUser.following) ? localUser.following.length : 0,
    profileImageUrl: localUser.profileImageUrl,
    coins: localUser.coins ?? 0,
  };

  const onFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileError('');
      const reader = new FileReader();
      reader.onload = () => { setImageToCrop(reader.result); setShowCropper(true); };
      reader.readAsDataURL(file);
    }
    e.target.value = null;
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCropDone = async () => {
    if (!imageToCrop || !croppedAreaPixels) return;
    setUploadingImage(true);
    setProfileError('');
    try {
      const croppedBlob = await createCroppedImage(imageToCrop, croppedAreaPixels);
      const file = new File([croppedBlob], `profile_${Date.now()}.jpg`, { type: 'image/jpeg' });
      const res = await api.uploadBusinessDoc(file, token);
      setFormData(prev => ({ ...prev, profileImageUrl: res.url }));
      setShowCropper(false);
      setImageToCrop(null);
    } catch (err) {
      console.error('Upload Failed:', err);
      setProfileError('Image upload failed. Please check your internet and try again.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProfile = async () => {
    if (uploadingImage) {
      setProfileError('Please wait for the image to finish uploading.');
      return;
    }

    setIsSaving(true);
    setProfileError('');
    try {
      const payload = {
        ...formData,
        skills: typeof formData.skills === 'string'
          ? formData.skills.split(',').map(s => s.trim()).filter(Boolean)
          : formData.skills
      };
      const res = await api.updateProfile(payload, token);
      localStorage.setItem('nexora_user', JSON.stringify(res.user));
      if (setUser) setUser(res.user);
      setLocalUser(res.user);
      setIsEditModalOpen(false);
    } catch (err) {
      console.error('Profile Update Failed:', err);
      setProfileError('Failed to save profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePostUpdate = (updated) => {
    const mergeUpdate = (post) =>
      post._id === updated._id ? { ...post, ...updated } : post;
    setPosts((prev) => prev.map(mergeUpdate));
    setSavedPosts((prev) => {
      const mergedPosts = prev.map(mergeUpdate);
      if (!Object.prototype.hasOwnProperty.call(updated, 'saves')) return mergedPosts;

      const currentUserId = user?.id || user?._id;
      return mergedPosts.filter((post) =>
        post.saves?.some((savedBy) =>
          String(savedBy?._id || savedBy) === String(currentUserId)
        )
      );
    });
  };

  const handlePostDelete = (postId) => {
    const keepPost = (post) => String(post._id) !== String(postId);
    setPosts((prev) => prev.filter(keepPost));
    setSavedPosts((prev) => prev.filter(keepPost));
  };

  const navItems = [
    { id: 'About', icon: User, label: 'About' },
    { id: 'Posts', icon: LayoutDashboard, label: 'Posts' },
    { id: 'Saved', icon: BookmarkCheck, label: 'Saved' },
    { id: 'Applied', icon: BriefcaseBusiness, label: 'Applied' },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-20 font-sans relative">

      {/* HERO */}
      <div className="bg-gradient-to-br from-[#031A4A] via-[#0A1C4F] to-[#003B99] rounded-b-[32px] sm:rounded-b-[40px] pt-6 sm:pt-8 pb-6 sm:pb-8 px-4 relative overflow-hidden shadow-lg">
        <div className="absolute top-10 right-0 w-48 h-48 sm:w-64 sm:h-64 opacity-20 pointer-events-none">
          <img src="/logo.png" alt="bg" className="w-full h-full object-contain filter blur-[2px] scale-150 translate-x-10" />
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          {/* Top bar */}
          <div className="flex items-center justify-between mb-6 sm:mb-8 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <img src="/logo.png" alt="Nexora" className="w-8 h-8 rounded-full border border-white/30 bg-white object-contain p-0.5 shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-white font-extrabold text-sm sm:text-lg tracking-[0.1em] leading-none">PROFILE</span>
                <span className="text-[#00A3FF] text-[7px] tracking-[0.3em] font-semibold uppercase mt-1">My Account</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* NXC chip → /wallet */}
              <button
                onClick={() => navigate('/wallet')}
                title="Open Wallet"
                className="flex items-center gap-1.5 bg-[#031A4A] text-white px-2.5 sm:px-3 py-2 rounded-full border border-white/20 text-xs font-bold hover:bg-[#003B99] transition shadow-md"
              >
                <Wallet size={14} className="text-[#00A3FF]" />
                <span>{profile.coins} NXC</span>
              </button>

              {/* Business button → /business */}
              <button
                onClick={() => navigate('/business')}
                title="Business"
                className="px-2.5 sm:px-3 py-2 rounded-full bg-white/10 border border-white/20 flex items-center gap-1.5 backdrop-blur-sm hover:bg-white/20 transition text-white text-xs font-bold"
              >
                <Building2 size={14} />
                <span className="hidden sm:inline">Business</span>
              </button>

              <button
                onClick={() => setIsEditModalOpen(true)}
                className="px-3 sm:px-4 py-2 rounded-full bg-white/10 border border-white/20 flex items-center justify-center gap-2 backdrop-blur-sm hover:bg-white/20 transition text-white text-xs font-bold"
              >
                <Edit3 size={14} />
                <span className="hidden sm:inline">Edit Profile</span>
              </button>

              <button
                onClick={() => navigate('/settings')}
                className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm hover:bg-white/20 transition"
              >
                <Settings size={16} className="text-white" />
              </button>
            </div>
          </div>

          {/* Profile row */}
          <div className="flex items-end gap-3 sm:gap-4 mb-4">
            <div className="relative shrink-0">
              <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full border-4 border-[#00A3FF] bg-[#E6F0FF] shadow-[0_0_20px_rgba(0,163,255,0.4)] overflow-hidden">
                <img src={profile.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.name}&backgroundColor=E6F0FF`} alt="Profile" className="w-full h-full object-cover" />
              </div>
              <button onClick={() => setIsEditModalOpen(true)} className="absolute bottom-0 right-0 w-6 h-6 sm:w-7 sm:h-7 bg-white text-[#031A4A] rounded-full flex items-center justify-center shadow-md border border-gray-200 hover:scale-110 transition z-20">
                <Camera size={12} />
              </button>
            </div>

            <div className="flex-1 pb-1 min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-white flex items-center gap-1 min-w-0">
                <span className="truncate max-w-[180px] sm:max-w-none">{profile.name}</span>
                <ShieldCheck size={14} className="text-[#00A3FF] fill-[#00A3FF]/20 shrink-0 sm:w-4 sm:h-4" />
              </h1>
              <p className="text-[#00A3FF] text-[11px] sm:text-xs font-semibold mt-0.5 truncate">
                {profile.occupation} {profile.company ? `• ${profile.company}` : ''}
              </p>

              <div className="flex items-center gap-3 sm:gap-5 mt-2 sm:mt-3">
                <div className="flex flex-col items-center">
                  <span className="text-white font-bold text-xs sm:text-sm">{posts.length}</span>
                  <span className="text-blue-200 text-[9px] sm:text-[10px] uppercase tracking-wider">Posts</span>
                </div>
                <div onClick={() => navigate('/network?tab=followers')} className="flex flex-col items-center cursor-pointer hover:opacity-80 transition">
                  <span className="text-white font-bold text-xs sm:text-sm">{profile.followersCount}</span>
                  <span className="text-blue-200 text-[9px] sm:text-[10px] uppercase tracking-wider">Followers</span>
                </div>
                <div onClick={() => navigate('/network?tab=following')} className="flex flex-col items-center cursor-pointer hover:opacity-80 transition">
                  <span className="text-white font-bold text-xs sm:text-sm">{profile.followingCount}</span>
                  <span className="text-blue-200 text-[9px] sm:text-[10px] uppercase tracking-wider">Following</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-amber-300 font-bold text-xs sm:text-sm">{appliedJobs.length}</span>
                  <span className="text-blue-200 text-[9px] sm:text-[10px] uppercase tracking-wider">Applied</span>
                </div>
              </div>
            </div>
          </div>

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-xs text-blue-200 mb-4">
            <span className="flex items-center gap-1"><MapPin size={11} /> {profile.address !== 'Not provided' ? profile.address : 'Nepal'}</span>
            <span className="flex items-center gap-1 truncate max-w-[180px]">
              <Mail size={11} className="shrink-0" /> <span className="truncate">{profile.email}</span>
            </span>
            {profile.mobile && (
              <span className="flex items-center gap-1"><Calendar size={11} /> Joined {profile.joinedAt}</span>
            )}
          </div>

          {/* NAV BAR */}
          <nav className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-1.5 sm:p-2 flex items-center gap-1 sm:gap-1.5">
            {navItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  className={`flex-1 min-w-0 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 px-1 py-2 sm:px-4 sm:py-2.5 rounded-xl transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#0055FF] to-[#00A3FF] text-white shadow-lg shadow-blue-500/30'
                      : 'text-blue-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <item.icon size={16} className="shrink-0 sm:w-[18px] sm:h-[18px]" />
                  <span className={`text-[9px] sm:text-sm leading-tight text-center truncate w-full sm:w-auto ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* CONTENT */}
      <div className="max-w-6xl mx-auto px-4 lg:px-8 mt-6">
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial="hidden" animate="visible" variants={staggerContainer}>

            {activeTab === 'About' && (
              <motion.div variants={fadeInUp} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-6 lg:col-span-2">
                  <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                    <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Personal Information
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Full Name</label><p className="text-sm font-medium text-gray-800 mt-1">{profile.name}</p></div>
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Email Address</label><p className="text-sm font-medium text-gray-800 mt-1 flex items-center gap-1.5 break-all">{profile.email} <ShieldCheck size={14} className="text-green-500 shrink-0" /></p></div>
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Mobile Number</label><p className="text-sm font-medium text-gray-800 mt-1">{profile.mobile || 'Not provided'}</p></div>
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Date of Birth</label><p className="text-sm font-medium text-gray-800 mt-1 flex items-center gap-1.5"><Calendar size={14} className="text-gray-400" /> {profile.dob}</p></div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                    <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Professional Details
                    </h2>
                    <div className="space-y-4">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0"><GraduationCap size={20} className="text-blue-600" /></div>
                        <div className="min-w-0"><h4 className="text-sm font-bold text-gray-900 break-words">{profile.education}</h4><p className="text-xs text-gray-500">Highest Education</p></div>
                      </div>
                      {profile.company && (
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0"><Building2 size={20} className="text-purple-600" /></div>
                          <div className="min-w-0"><h4 className="text-sm font-bold text-gray-900 break-words">{profile.company}</h4><p className="text-xs text-gray-500">Company / Organization</p></div>
                        </div>
                      )}
                      {profile.bio && (
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0"><Briefcase size={20} className="text-amber-600" /></div>
                          <div className="min-w-0"><h4 className="text-sm font-bold text-gray-900 break-words">{profile.bio}</h4><p className="text-xs text-gray-500">Experience</p></div>
                        </div>
                      )}
                      {profile.website && (
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center shrink-0"><Globe size={20} className="text-green-600" /></div>
                          <div className="min-w-0"><a href={profile.website} target="_blank" rel="noreferrer" className="text-sm font-bold text-[#00A3FF] hover:underline break-all">{profile.website}</a><p className="text-xs text-gray-500">Website</p></div>
                        </div>
                      )}
                      {profile.linkedinUrl && (
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0"><LinkIcon size={20} className="text-[#0A66C2]" /></div>
                          <div className="min-w-0"><a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="text-sm font-bold text-[#00A3FF] hover:underline">LinkedIn Profile</a><p className="text-xs text-gray-500">Professional Network</p></div>
                        </div>
                      )}
                      {profile.githubUrl && (
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center shrink-0"><Code2 size={20} className="text-gray-800" /></div>
                          <div className="min-w-0"><a href={profile.githubUrl} target="_blank" rel="noreferrer" className="text-sm font-bold text-[#00A3FF] hover:underline">GitHub Profile</a><p className="text-xs text-gray-500">Code Repository</p></div>
                        </div>
                      )}
                    </div>
                  </div>

                  {profile.skills.length > 0 && (
                    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                      <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Skills
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {profile.skills.map((skill, index) => (
                          <span key={index} className="bg-[#E6F0FF] text-[#0055FF] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                            <Code2 size={12} /> {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                    <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <MapPin size={18} className="text-[#00A3FF]" /> Location
                    </h2>
                    <p className="text-sm leading-relaxed text-gray-600">{profile.address}</p>
                  </motion.div>

                  <motion.div variants={fadeInUp} className="bg-gradient-to-br from-[#031A4A] to-[#003B99] rounded-2xl p-5 shadow-lg text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
                    <h3 className="font-bold text-base mb-1 relative z-10 flex items-center gap-2">
                      <Crown size={18} className="text-[#FFD700] fill-[#FFD700]" />
                      Premium Member
                    </h3>
                    <p className="text-blue-200 text-xs mb-4 relative z-10">
                      Enjoy advanced features and more benefits!
                    </p>
                    <button
                      onClick={() => navigate('/premium')}
                      className="w-full bg-white/10 border border-white/20 text-white text-xs font-bold py-2.5 rounded-xl hover:bg-white/20 transition relative z-10"
                    >
                      Explore Premium
                    </button>
                  </motion.div>

                  <motion.div variants={fadeInUp} className="bg-gradient-to-br from-[#031A4A] to-[#003B99] rounded-2xl p-5 shadow-lg text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
                    <h3 className="font-bold text-base mb-1 relative z-10">Invite Friends</h3>
                    <p className="text-blue-200 text-xs mb-4 relative z-10">Share your code and earn 5 coins per friend.</p>
                    <div className="bg-white/10 border border-white/20 rounded-xl p-3 flex items-center justify-between relative z-10">
                      <span className="font-mono text-xs sm:text-sm tracking-widest font-bold uppercase truncate">{profile.referralCode}</span>
                      <button onClick={() => { navigator.clipboard.writeText(profile.referralCode); alert('Code copied!'); }} className="bg-white text-[#031A4A] text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-gray-100 transition shrink-0 ml-2">Copy</button>
                    </div>
                  </motion.div>

                  <motion.div variants={fadeInUp} className="text-center">
                    <p className="text-xs text-gray-400 font-medium">Member since {profile.joinedAt}</p>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {activeTab === 'Posts' && (
              <motion.div variants={fadeInUp} className="max-w-3xl mx-auto space-y-4">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> My Posts
                </h2>
                {loadingPosts ? (
                  <div className="flex justify-center py-6"><div className="w-6 h-6 border-2 border-[#00A3FF] border-t-transparent rounded-full animate-spin"></div></div>
                ) : posts.length === 0 ? (
                  <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
                    <p className="text-gray-500 text-sm">You haven't posted anything yet.</p>
                  </div>
                ) : (
                  posts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      currentUser={user}
                      token={token}
                      onUpdate={handlePostUpdate}
                      onDelete={handlePostDelete}
                      showVisibilityControl
                    />
                  ))
                )}
              </motion.div>
            )}

            {activeTab === 'Saved' && (
              <motion.div variants={fadeInUp} className="max-w-3xl mx-auto space-y-4">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Saved Posts
                </h2>
                {loadingSaved ? (
                  <div className="flex justify-center py-6"><div className="w-6 h-6 border-2 border-[#00A3FF] border-t-transparent rounded-full animate-spin"></div></div>
                ) : savedError ? (
                  <div className="text-center py-8 bg-white rounded-2xl border border-red-100">
                    <p className="text-red-600 text-sm">{savedError}</p>
                    <button onClick={() => setTabRetry((retry) => retry + 1)} className="mt-2 text-[#00A3FF] text-sm font-semibold hover:underline">
                      Try again
                    </button>
                  </div>
                ) : savedPosts.length === 0 ? (
                  <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
                    <BookmarkCheck size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">You haven't saved any posts yet.</p>
                    <p className="text-gray-400 text-xs mt-1">Posts you save will appear here.</p>
                  </div>
                ) : (
                  savedPosts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      currentUser={user}
                      token={token}
                      onUpdate={handlePostUpdate}
                      onDelete={handlePostDelete}
                    />
                  ))
                )}
              </motion.div>
            )}

            {activeTab === 'Applied' && (
              <motion.div variants={fadeInUp} className="max-w-3xl mx-auto space-y-3">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Applied Jobs & Internships
                </h2>
                {loadingApplied ? (
                  <div className="flex justify-center py-6"><div className="w-6 h-6 border-2 border-[#00A3FF] border-t-transparent rounded-full animate-spin"></div></div>
                ) : appliedError ? (
                  <div className="text-center py-8 bg-white rounded-2xl border border-red-100">
                    <p className="text-red-600 text-sm">{appliedError}</p>
                    <button onClick={() => setTabRetry((retry) => retry + 1)} className="mt-2 text-[#00A3FF] text-sm font-semibold hover:underline">
                      Try again
                    </button>
                  </div>
                ) : appliedJobs.length === 0 ? (
                  <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
                    <BriefcaseBusiness size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">You haven't applied to any jobs yet.</p>
                    <button onClick={() => navigate('/work')} className="mt-3 bg-[#00A3FF] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 transition">
                      Browse Jobs
                    </button>
                  </div>
                ) : (
                  appliedJobs.map(app => {
                    const job = app.job || app;
                    const business = job.business || app.business;
                    const statusColor =
                      app.status === 'Accepted' ? 'bg-green-50 text-green-600' :
                      app.status === 'Rejected' ? 'bg-red-50 text-red-600' :
                      'bg-amber-50 text-amber-600';
                    const StatusIcon =
                      app.status === 'Accepted' ? CheckCircle :
                      app.status === 'Rejected' ? XCircle : Clock;

                    return (
                      <div key={app._id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex items-start gap-3">
                          <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 overflow-hidden">
                            {business?.logoUrl ? (
                              <img src={business.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                            ) : (
                              <Building2 size={22} className="text-blue-600" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-gray-900 text-sm sm:text-base truncate">{job.title}</h3>
                            <p className="text-[11px] sm:text-sm text-gray-500 truncate">{business?.brandName || business?.legalName || 'Company'}</p>
                            <p className="text-[10px] sm:text-xs text-gray-400 flex items-center gap-2 mt-1 flex-wrap">
                              <span className="flex items-center gap-0.5"><MapPin size={10} /> {job.location || '—'}</span>
                              <span>•</span>
                              <span>{job.type || 'Job'}</span>
                              {job.workType && <><span>•</span><span>{job.workType}</span></>}
                            </p>
                          </div>
                          <span className={`px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide shrink-0 flex items-center gap-1 ${statusColor}`}>
                            <StatusIcon size={10} /> {app.status || 'Pending'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
                          <p className="text-[10px] text-gray-400">
                            Applied {new Date(app.createdAt).toLocaleDateString()}
                          </p>
                          <button onClick={() => navigate(`/job/${job._id}`)} className="text-[11px] font-bold text-[#00A3FF] hover:underline flex items-center gap-1">
                            View Job <Eye size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </motion.div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>

      {/* EDIT PROFILE MODAL */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
              <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-100 flex items-center justify-between z-10">
                <h2 className="text-xl font-bold text-gray-900">Edit Profile</h2>
                <button onClick={() => setIsEditModalOpen(false)} className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition"><X size={20} className="text-gray-500" /></button>
              </div>

              <div className="p-6 space-y-6">
                {profileError && !showCropper && (
                  <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-xl text-sm">
                    {profileError}
                  </div>
                )}

                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    <img src={formData.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${formData.name}`} className="w-24 h-24 rounded-full border-4 border-[#00A3FF] object-cover" />
                    <button onClick={() => fileInputRef.current?.click()} disabled={uploadingImage} className="absolute bottom-0 right-0 w-8 h-8 bg-[#00A3FF] text-white rounded-full flex items-center justify-center border-2 border-white shadow-md disabled:opacity-50">
                      {uploadingImage ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={onFileChange} disabled={uploadingImage} />
                  </div>
                  <p className="text-xs text-gray-500">
                    {uploadingImage ? 'Uploading image...' : 'Tap to change profile picture'}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Full Name</label>
                    <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Mobile Number</label>
                    <input type="text" value={formData.mobile} onChange={e => setFormData({...formData, mobile: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Address</label>
                    <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Occupation</label>
                    <input type="text" value={formData.occupation} onChange={e => setFormData({...formData, occupation: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Company</label>
                    <input type="text" value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Education (School, Undergraduate, Graduation)</label>
                    <input type="text" value={formData.education} onChange={e => setFormData({...formData, education: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Skills (Comma separated)</label>
                    <input type="text" value={formData.skills} onChange={e => setFormData({...formData, skills: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Experience</label>
                    <input type="text" value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <h3 className="text-sm font-bold text-gray-900">Social Links</h3>
                  <div className="flex items-center gap-2">
                    <LinkIcon size={18} className="text-gray-400" />
                    <input type="text" placeholder="Website URL" value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-[18px] text-center font-bold text-[#0A66C2]">in</span>
                    <input type="text" placeholder="LinkedIn Profile URL" value={formData.linkedinUrl} onChange={e => setFormData({...formData, linkedinUrl: e.target.value})} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Code2 size={18} className="text-gray-800" />
                    <input type="text" placeholder="GitHub Profile URL" value={formData.githubUrl} onChange={e => setFormData({...formData, githubUrl: e.target.value})} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                </div>

                <button onClick={handleSaveProfile} disabled={isSaving || uploadingImage} className="w-full bg-[#00A3FF] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-600 transition shadow-md disabled:opacity-50 mt-4">
                  {isSaving || uploadingImage ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  {isSaving ? 'Saving Changes...' : uploadingImage ? 'Waiting for image...' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* IMAGE CROPPER MODAL */}
      {showCropper && imageToCrop && (
        <div className="fixed inset-0 bg-black/80 z-[200] flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-bold text-gray-900">Crop Profile Picture</h3>
              <button onClick={() => { setShowCropper(false); setImageToCrop(null); }} className="p-2 hover:bg-gray-100 rounded-full"><X size={20} /></button>
            </div>
            <div className="relative w-full h-80 bg-gray-900">
              <Cropper
                image={imageToCrop}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>
            <div className="p-4 space-y-4">
              {profileError && (
                <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-xl text-sm">
                  {profileError}
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Zoom</label>
                <input type="range" value={zoom} min={1} max={3} step={0.1} onChange={(e) => setZoom(e.target.value)} className="w-full accent-[#00A3FF]" />
              </div>
              <button onClick={handleCropDone} disabled={uploadingImage} className="w-full bg-[#00A3FF] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-600 transition">
                {uploadingImage ? <Loader2 className="animate-spin" size={18} /> : 'Done & Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}