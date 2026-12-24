import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Cropper from 'react-easy-crop';
import {
  ArrowLeft, Mail, MapPin, Calendar, GraduationCap, Globe, Building2, Camera,
  Settings, Crown, Code2,
  Edit3, X, Loader2, Save, Briefcase, Link as LinkIcon,
  Eye, LayoutDashboard, User, BookmarkCheck, Plus, Star,
  BriefcaseBusiness, Clock, CheckCircle, XCircle, Wallet, Menu, Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import PostCard from '../components/PostCard';
import NameWithBadge from '../components/NameWithBadge';
import { profileUrl } from '../lib/profileUrl';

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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [activeTab, setActiveTab] = useState(() => {
    const requestedTab = searchParams.get('tab')?.toLowerCase();
    if (requestedTab === 'saved') return 'Saved';
    if (requestedTab === 'applied') return 'Applied';
    if (requestedTab === 'posts') return 'Posts';
    return 'About';
  });

  const [localUser, setLocalUser] = useState(user);
  const [formData, setFormData] = useState({});
  const [ratingsData, setRatingsData] = useState({
    summary: { average: 0, count: 0 },
    ratings: [],
  });
  const reviewsRef = useRef(null);

  const [imageToCrop, setImageToCrop] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [showCropper, setShowCropper] = useState(false);
  const [bannerToCrop, setBannerToCrop] = useState(null);
  const [bannerCrop, setBannerCrop] = useState({ x: 0, y: 0 });
  const [bannerZoom, setBannerZoom] = useState(1);
  const [bannerCroppedPixels, setBannerCroppedPixels] = useState(null);
  const [showBannerCropper, setShowBannerCropper] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const bannerInputRef = useRef(null);

  useEffect(() => {
    if (localUser) {
      setFormData({
        name: localUser.name || '', profileImageUrl: localUser.profileImageUrl || '', bannerUrl: localUser.bannerUrl || '', mobile: localUser.mobile || '',
        username: localUser.username || '',
        address: localUser.address || '', education: localUser.education || '', occupation: localUser.occupation || '',
        company: localUser.company || '', website: localUser.website || '', skills: localUser.skills ? localUser.skills.join(', ') : '',
        linkedinUrl: localUser.linkedinUrl || '', githubUrl: localUser.githubUrl || '', bio: localUser.bio || '',
        hometown: localUser.hometown || '',
        educations: Array.isArray(localUser.educations) ? localUser.educations : [],
        experiences: Array.isArray(localUser.experiences) ? localUser.experiences : [],
        hobbies: Array.isArray(localUser.hobbies) ? localUser.hobbies : [],
        socialLinks: Array.isArray(localUser.socialLinks) ? localUser.socialLinks : [],
      });
    }
  }, [localUser]);

  useEffect(() => {
    if (!token) return;
    api.me(token)
      .then((response) => {
        if (response?.user) {
          setLocalUser(response.user);
          if (setUser) setUser(response.user);
          localStorage.setItem('nexora_user', JSON.stringify(response.user));
        }
      })
      .catch(() => {});
  }, [token, setUser]);

  useEffect(() => {
    const userId = localUser?._id || localUser?.id;
    if (!userId || !token) return;
    let cancelled = false;
    api.getUserRatings(userId, token)
      .then((response) => {
        if (!cancelled) {
          setRatingsData(response || { summary: { average: 0, count: 0 }, ratings: [] });
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [localUser?._id, localUser?.id, token]);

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

  const scrollToReviews = () => {
    setActiveTab('About');
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('tab');
      return next;
    }, { replace: true });
    setTimeout(() => {
      reviewsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (tab === 'About') next.delete('tab');
      else next.set('tab', tab.toLowerCase());
      return next;
    }, { replace: true });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  if (!localUser) return null;

  const isPremiumPlan =
    localUser.plan === 'premium' &&
    (!localUser.planExpiresAt || new Date(localUser.planExpiresAt) > new Date());

  const profile = {
    ...localUser,
    username: localUser.username || '',
    gender: localUser.gender || 'Not provided',
    dob: localUser.dob ? new Date(localUser.dob).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Not provided',
    address: [localUser.tole, localUser.municipality, localUser.district, localUser.province, localUser.country].filter(Boolean).join(', ') || localUser.address || 'Not provided',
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
    hometown: localUser.hometown || '',
    educations: Array.isArray(localUser.educations) ? localUser.educations : [],
    experiences: Array.isArray(localUser.experiences) ? localUser.experiences : [],
    hobbies: Array.isArray(localUser.hobbies) ? localUser.hobbies : [],
    socialLinks: Array.isArray(localUser.socialLinks) ? localUser.socialLinks : [],
    ratingSummary: localUser.ratingSummary || { average: 0, count: 0 },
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

  const onBannerFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsEditModalOpen(true);
    if (!file.type.startsWith('image/')) {
      setProfileError('Please select an image');
      e.target.value = '';
      return;
    }

    setProfileError('');
    setBannerCrop({ x: 0, y: 0 });
    setBannerZoom(1);
    setBannerCroppedPixels(null);
    const reader = new FileReader();
    reader.onload = () => {
      setBannerToCrop(reader.result);
      setShowBannerCropper(true);
    };
    reader.onerror = () => {
      setProfileError('Could not read the selected image. Please try another file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const onBannerCropComplete = (_area, pixels) => {
    setBannerCroppedPixels(pixels);
  };

  const handleBannerCropDone = async () => {
    if (!bannerToCrop || !bannerCroppedPixels) return;
    setUploadingBanner(true);
    setProfileError('');
    try {
      const croppedBlob = await createCroppedImage(bannerToCrop, bannerCroppedPixels);
      if (!croppedBlob) throw new Error('Could not crop the selected image');
      const file = new File([croppedBlob], `banner_${Date.now()}.jpg`, { type: 'image/jpeg' });
      const res = await api.uploadBusinessDoc(file, token);
      if (!res?.url) throw new Error('Image upload did not return a URL');
      setFormData((prev) => ({ ...prev, bannerUrl: res.url }));
      setShowBannerCropper(false);
      setBannerToCrop(null);
    } catch (err) {
      console.error('Banner upload failed:', err);
      setProfileError('Banner upload failed. Please try again.');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleSaveProfile = async () => {
    if (uploadingImage || uploadingBanner) {
      setProfileError('Please wait for the image upload to finish.');
      return;
    }

    setIsSaving(true);
    setProfileError('');
    try {
      const {
        name: _name,
        email: _email,
        mobile: _mobile,
        username: _username,
        address: _address,
        ...editable
      } = formData;
      const payload = {
        ...editable,
        skills: typeof formData.skills === 'string'
          ? formData.skills.split(',').map(s => s.trim()).filter(Boolean)
          : formData.skills,
        hobbies: (formData.hobbies || []).map((hobby) => String(hobby).trim()).filter(Boolean),
        socialLinks: (formData.socialLinks || []).filter((link) => link.platform || link.url),
      };
      const res = await api.updateProfile(payload, token);
      localStorage.setItem('nexora_user', JSON.stringify(res.user));
      if (setUser) setUser(res.user);
      setLocalUser(res.user);
      setIsEditModalOpen(false);
    } catch (err) {
      console.error('Profile Update Failed:', err);
      setProfileError(err.message || 'Failed to save profile. Please try again.');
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

      {/* ============ BANNER ============ */}
      <div className="relative w-full h-40 sm:h-56 lg:h-64 bg-gradient-to-br from-[#031A4A] via-[#0A1C4F] to-[#003B99] overflow-hidden">
        {profile.bannerUrl && (
          <img
            src={profile.bannerUrl}
            alt="Profile banner"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
        {!profile.bannerUrl && (
          <div className="absolute top-4 right-0 w-40 h-40 sm:w-56 sm:h-56 opacity-20 pointer-events-none">
            <img src="/logo.png" alt="" className="w-full h-full object-contain filter blur-[2px] scale-150 translate-x-10" />
          </div>
        )}

        <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-4">

          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={() => navigate('/wallet')}
              title="Open Wallet"
              className="flex items-center gap-1.5 px-3 py-2 rounded-full backdrop-blur-md border border-white/30 hover:bg-white/25 transition text-white text-xs font-bold bg-white/15 dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/20"
            >
              <Wallet size={14} className="text-[#00A3FF]" />
              <span>{profile.coins} NXC</span>
            </button>
            <button
              onClick={() => navigate('/business')}
              className="px-3 py-2 rounded-full backdrop-blur-md border border-white/30 flex items-center gap-1.5 hover:bg-white/25 transition text-white text-xs font-bold bg-white/15 dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/20"
            >
              <Building2 size={14} />
              <span>Business</span>
            </button>
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="px-3 py-2 rounded-full backdrop-blur-md border border-white/30 flex items-center gap-1.5 hover:bg-white/25 transition text-white text-xs font-bold bg-white/15 dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/20"
            >
              <Edit3 size={14} />
              <span>Edit Profile</span>
            </button>
            {isPremiumPlan && (
              <button
                onClick={() => navigate('/dashboard')}
                title="Dashboard"
                className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white hover:bg-black/60 transition"
              >
                <LayoutDashboard size={16} />
              </button>
            )}
            <button
              onClick={() => navigate('/settings')}
              aria-label="Settings"
              className="w-9 h-9 rounded-full backdrop-blur-md border border-white/30 flex items-center justify-center transition text-white bg-white/15 hover:bg-white/25 dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/20"
            >
              <Settings size={16} />
            </button>
          </div>

          <div className="sm:hidden ml-auto flex items-center gap-2">
            <button
              onClick={() => navigate('/network?tab=companions')}
              aria-label="Companions"
              className="w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition bg-white/15 border-white/30 text-white hover:bg-white/25 dark:bg-white/10 dark:border-white/20 dark:text-white dark:hover:bg-white/20"
            >
              <Users size={18} />
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={isMobileMenuOpen}
              className="w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition bg-white/15 border-white/30 text-white hover:bg-white/25 dark:bg-white/10 dark:border-white/20 dark:text-white dark:hover:bg-white/20"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[90] sm:hidden"
              />
              <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'tween', ease: 'easeOut', duration: 0.28 }}
                className="fixed top-0 right-0 h-full w-72 max-w-[85vw] bg-[#031A4A] border-l border-white/15 shadow-2xl z-[100] sm:hidden flex flex-col"
              >
                <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
                  <span className="text-white font-extrabold text-sm tracking-[0.1em]">MENU</span>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center hover:bg-white/20 transition"
                  >
                    <X size={18} className="text-white" />
                  </button>
                </div>
                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                  <button onClick={() => { setIsMobileMenuOpen(false); navigate('/wallet'); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-white text-sm font-semibold hover:bg-white/10 transition">
                    <Wallet size={18} className="text-[#00A3FF]" /><span>{profile.coins} NXC</span>
                  </button>
                  <button onClick={() => { setIsMobileMenuOpen(false); navigate('/business'); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-white text-sm font-semibold hover:bg-white/10 transition">
                    <Building2 size={18} className="text-[#00A3FF]" /><span>Business</span>
                  </button>
                  <button onClick={() => { setIsMobileMenuOpen(false); navigate('/network?tab=companions'); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-white text-sm font-semibold hover:bg-white/10 transition">
                    <Users size={18} className="text-[#00A3FF]" /><span>Companions</span>
                  </button>
                  <button onClick={() => { setIsMobileMenuOpen(false); setIsEditModalOpen(true); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-white text-sm font-semibold hover:bg-white/10 transition">
                    <Edit3 size={18} className="text-[#00A3FF]" /><span>Edit Profile</span>
                  </button>
                  <button onClick={() => { setIsMobileMenuOpen(false); navigate('/premium'); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-white text-sm font-semibold hover:bg-white/10 transition">
                    <Crown size={18} className="text-[#FFD700]" /><span>Go Premium</span>
                  </button>
                  {isPremiumPlan && (
                    <button onClick={() => { setIsMobileMenuOpen(false); navigate('/dashboard'); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-white text-sm font-semibold hover:bg-white/10 transition">
                      <LayoutDashboard size={18} className="text-[#00A3FF]" /><span>Dashboard</span>
                    </button>
                  )}
                  <button onClick={() => { setIsMobileMenuOpen(false); navigate('/settings'); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-white text-sm font-semibold hover:bg-white/10 transition">
                    <Settings size={18} className="text-[#00A3FF]" /><span>Settings and Privacy</span>
                  </button>
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* <button
          type="button"
          onClick={() => {
            setIsEditModalOpen(true);
            bannerInputRef.current?.click();
          }}
          disabled={uploadingBanner}
          className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/50 backdrop-blur-sm border border-white/30 text-white text-xs font-bold hover:bg-black/70 transition disabled:opacity-50"
          title="Change banner"
          aria-label="Change profile banner"
        >
          {uploadingBanner ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
          <span className="hidden sm:inline">{uploadingBanner ? 'Uploading...' : 'Change Banner'}</span>
        </button> */}
        <input
          type="file"
          ref={bannerInputRef}
          className="hidden"
          accept="image/*"
          onChange={onBannerFileChange}
          disabled={uploadingBanner}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-12 sm:-mt-14 relative z-10">
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-gray-100 p-4 sm:p-6">
          <div className="flex items-end gap-3 sm:gap-4">
            <div className="relative shrink-0">
              <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-full border-4 border-white bg-[#E6F0FF] shadow-lg overflow-hidden -mt-2 sm:-mt-4">
                <img
                  src={profile.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.name}&backgroundColor=E6F0FF`}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              </div>
              <button
                onClick={() => setIsEditModalOpen(true)}
                aria-label="Change profile picture"
                className="absolute bottom-0 right-0 w-7 h-7 sm:w-8 sm:h-8 bg-white text-[#031A4A] rounded-full flex items-center justify-center shadow-md border border-gray-200 hover:scale-110 transition z-20"
              >
                <Camera size={13} />
              </button>
            </div>

            <div className="flex-1 min-w-0 pb-1">
              <h1 className="text-base sm:text-2xl font-bold text-gray-900 flex items-center gap-1.5 min-w-0">
                <NameWithBadge
                  name={profile.name}
                  plan={profile.plan}
                  className="font-bold"
                />
              </h1>
              {profile.username && (
                <p className="mt-0.5 truncate text-xs text-gray-500">@{profile.username}</p>
              )}
              <p className="text-[#00A3FF] text-xs sm:text-sm font-semibold mt-0.5 truncate">
                {profile.occupation}{profile.company ? ` • ${profile.company}` : ''}
              </p>
              <button
                type="button"
                onClick={scrollToReviews}
                title="View reviews"
                className="flex items-center gap-1.5 mt-1 hover:opacity-80 transition"
              >
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((number) => (
                    <Star
                      key={number}
                      size={13}
                      className={number <= Math.round(ratingsData.summary.average || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}
                    />
                  ))}
                </div>
                <span className="text-gray-900 text-xs font-bold">{ratingsData.summary.average || 0}</span>
                <span className="text-gray-500 text-[10px]">({ratingsData.summary.count || 0} ratings)</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 mt-4 pt-4 border-t border-gray-100">
            <div className="flex flex-col items-center flex-1">
              <span className="text-gray-900 font-bold text-sm sm:text-lg">{posts.length}</span>
              <span className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider">Posts</span>
            </div>
            <div onClick={() => navigate('/network?tab=followers')} className="flex flex-col items-center flex-1 cursor-pointer hover:opacity-70 transition">
              <span className="text-gray-900 font-bold text-sm sm:text-lg">{profile.followersCount}</span>
              <span className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider">Followers</span>
            </div>
            <div onClick={() => navigate('/network?tab=following')} className="flex flex-col items-center flex-1 cursor-pointer hover:opacity-70 transition">
              <span className="text-gray-900 font-bold text-sm sm:text-lg">{profile.followingCount}</span>
              <span className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider">Following</span>
            </div>
            <div className="flex flex-col items-center flex-1">
              <span className="text-amber-500 font-bold text-sm sm:text-lg">{appliedJobs.length}</span>
              <span className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider">Applied</span>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100">
            {profile.bio?.trim() ? (
              <p className="text-sm text-gray-700 leading-6 whitespace-pre-wrap break-words">{profile.bio}</p>
            ) : (
              <p className="text-sm text-gray-400 italic">No bio added yet.</p>
            )}
          </div>
        </div>

        <nav className="mt-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex items-center gap-1">
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                className={`flex-1 min-w-0 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 px-1 py-2 sm:px-4 sm:py-2.5 rounded-xl transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0055FF] to-[#00A3FF] text-white shadow-lg shadow-blue-500/30'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <item.icon size={16} className="shrink-0 sm:w-[18px] sm:h-[18px]" />
                <span className={`text-[10px] sm:text-sm leading-tight text-center truncate w-full sm:w-auto ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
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
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Username</label><p className="text-sm font-medium text-gray-800 mt-1">@{profile.username || 'Not set'}</p></div>
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Email Address</label><p className="text-sm font-medium text-gray-800 mt-1 flex items-center gap-1.5 break-all">{profile.email}</p></div>
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Mobile Number</label><p className="text-sm font-medium text-gray-800 mt-1">{profile.mobile || 'Not provided'}</p></div>
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Date of Birth</label><p className="text-sm font-medium text-gray-800 mt-1 flex items-center gap-1.5"><Calendar size={14} className="text-gray-400" /> {profile.dob}</p></div>
                      <div><label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Joined Date</label><p className="text-sm font-medium text-gray-800 mt-1 flex items-center gap-1.5"><Calendar size={14} className="text-gray-400" /> {profile.joinedAt}</p></div>

                      
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                    <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Professional Details
                    </h2>
                    <div className="space-y-4">
                      {profile.educations.length > 0 ? profile.educations.map((education, index) => (
                        <div key={index} className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0"><GraduationCap size={20} className="text-blue-600" /></div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-gray-900 break-words">{education.level}{education.field ? ` — ${education.field}` : ''}</h4>
                            <p className="text-xs text-gray-500">{education.institution}</p>
                            {(education.startYear || education.endYear) && <p className="text-[11px] text-gray-400">{education.startYear}{education.startYear && (education.currentlyStudying || education.endYear) ? ' – ' : ''}{education.currentlyStudying ? 'Present' : education.endYear}</p>}
                          </div>
                        </div>
                      )) : (
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0"><GraduationCap size={20} className="text-blue-600" /></div>
                          <div className="min-w-0"><h4 className="text-sm font-bold text-gray-900 break-words">{profile.education}</h4><p className="text-xs text-gray-500">Highest Education</p></div>
                        </div>
                      )}
                      {profile.company && (
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0"><Building2 size={20} className="text-purple-600" /></div>
                          <div className="min-w-0"><h4 className="text-sm font-bold text-gray-900 break-words">{profile.company}</h4><p className="text-xs text-gray-500">Company / Organization</p></div>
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
                      {profile.experiences.map((experience, index) => (
                        <div key={index} className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0"><Briefcase size={20} className="text-amber-600" /></div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-gray-900 break-words">{experience.title}</h4>
                            <p className="text-xs text-gray-500">{experience.company}{experience.location ? ` • ${experience.location}` : ''}</p>
                            {(experience.startDate || experience.endDate) && <p className="text-[11px] text-gray-400">{experience.startDate}{experience.startDate && (experience.current || experience.endDate) ? ' – ' : ''}{experience.current ? 'Present' : experience.endDate}</p>}
                            {experience.description && <p className="mt-1 text-xs text-gray-600 whitespace-pre-wrap">{experience.description}</p>}
                          </div>
                        </div>
                      ))}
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
                  {profile.hobbies.length > 0 && (
                    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                      <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Hobbies
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {profile.hobbies.map((hobby, index) => (
                          <span key={index} className="bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg text-xs font-bold">{hobby}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {profile.socialLinks.length > 0 && (
                    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                      <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Social Links
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {profile.socialLinks.map((link, index) => link.url && (
                          <a key={index} href={link.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-bold text-[#00A3FF] bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100">
                            <LinkIcon size={12} /> {link.platform || 'Link'}
                          </a>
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

                  <motion.div ref={reviewsRef} variants={fadeInUp} className="scroll-mt-24 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                    <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <Star size={18} className="text-amber-400 fill-amber-400" /> Ratings &amp; Reviews
                    </h2>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((number) => (
                          <Star key={number} size={18} className={number <= Math.round(ratingsData.summary.average || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'} />
                        ))}
                      </div>
                      <p className="text-sm font-bold text-gray-900">{ratingsData.summary.average || 0}</p>
                      <p className="text-xs text-gray-500">({ratingsData.summary.count || 0} ratings)</p>
                    </div>
                    {ratingsData.ratings.length === 0 ? (
                      <p className="text-xs text-gray-400 italic">No reviews yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {ratingsData.ratings.map((rating) => (
                          <div key={rating._id} className="border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                            <div className="flex items-center gap-2 mb-1">
                              <img src={rating.rater?.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(rating.rater?.name || 'U')}`} alt="" className="w-7 h-7 rounded-full border border-gray-200" />
                              <button type="button" onClick={() => navigate(profileUrl(rating.rater))} className="truncate text-xs font-bold text-gray-800 hover:text-[#00A3FF]">
                                {rating.rater?.name || 'User'}
                              </button>
                              <div className="ml-auto flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((number) => (
                                  <Star key={number} size={11} className={number <= rating.stars ? 'text-amber-400 fill-amber-400' : 'text-gray-300'} />
                                ))}
                              </div>
                            </div>
                            {rating.review && <p className="pl-9 text-xs text-gray-600 whitespace-pre-wrap">{rating.review}</p>}
                          </div>
                        ))}
                      </div>
                    )}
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

                  {/* <motion.div variants={fadeInUp} className="text-center">
                    <p className="text-xs text-gray-400 font-medium">Member since {profile.joinedAt}</p>
                  </motion.div> */}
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
                {profileError && !showCropper && !showBannerCropper && (
                  <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-xl text-sm">
                    {profileError}
                  </div>
                )}

                {/* <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-[11px] text-blue-800">
                  Name, email, mobile, username, and address are managed in{' '}
                  <button
                    type="button"
                    onClick={() => { setIsEditModalOpen(false); navigate('/settings/account'); }}
                    className="font-bold underline hover:text-blue-600"
                  >
                    Settings → Account
                  </button>.
                </div> */}

                <div className="flex flex-col items-center gap-2">
                  <div className="relative w-full max-w-md h-28 rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                    {formData.bannerUrl ? (
                      <img src={formData.bannerUrl} alt="Banner" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                        No banner yet
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => bannerInputRef.current?.click()}
                      disabled={uploadingBanner}
                      className="absolute bottom-2 right-2 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold hover:bg-black/80 disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {uploadingBanner ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
                      {uploadingBanner ? 'Uploading...' : 'Change Banner'}
                    </button>
                  </div>
                </div>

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
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Occupation</label>
                    <input type="text" value={formData.occupation} onChange={e => setFormData({...formData, occupation: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Company</label>
                    <input type="text" value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Hometown</label>
                    <input type="text" value={formData.hometown || ''} onChange={e => setFormData({...formData, hometown: e.target.value})} placeholder="e.g. Pokhara, Nepal" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">
                      Short Bio <span className="text-gray-400 normal-case font-normal">({(formData.bio || '').length}/200)</span>
                    </label>
                    <textarea
                      value={formData.bio || ''}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value.slice(0, 200) })}
                      rows={3}
                      maxLength={200}
                      placeholder="Tell people a bit about yourself..."
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none resize-none"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Education</label>
                      <button type="button" onClick={() => setFormData(prev => ({ ...prev, educations: [...(prev.educations || []), { level: 'Undergraduate', institution: '', field: '', startYear: '', endYear: '', currentlyStudying: false }].slice(0, 10) }))} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-[#00A3FF]"><Plus size={13} /> Add</button>
                    </div>
                    {(formData.educations || []).map((edu, index) => (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
                        <select value={edu.level || 'Other'} onChange={e => setFormData(prev => ({ ...prev, educations: prev.educations.map((item, i) => i === index ? { ...item, level: e.target.value } : item) }))} className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm">
                          {['School','High School','Undergraduate','Graduate','Post Graduate','Doctoral','Other'].map(level => <option key={level}>{level}</option>)}
                        </select>
                        <input value={edu.institution || ''} onChange={e => setFormData(prev => ({ ...prev, educations: prev.educations.map((item, i) => i === index ? { ...item, institution: e.target.value } : item) }))} placeholder="Institution" className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                        <input value={edu.field || ''} onChange={e => setFormData(prev => ({ ...prev, educations: prev.educations.map((item, i) => i === index ? { ...item, field: e.target.value } : item) }))} placeholder="Field of study" className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                        <div className="flex items-center gap-2">
                          <input value={edu.startYear || ''} onChange={e => setFormData(prev => ({ ...prev, educations: prev.educations.map((item, i) => i === index ? { ...item, startYear: e.target.value } : item) }))} placeholder="Start" className="min-w-0 flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                          <input value={edu.endYear || ''} disabled={edu.currentlyStudying} onChange={e => setFormData(prev => ({ ...prev, educations: prev.educations.map((item, i) => i === index ? { ...item, endYear: e.target.value } : item) }))} placeholder="End" className="min-w-0 flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm disabled:opacity-50" />
                        </div>
                        <label className="md:col-span-2 flex items-center gap-2 text-xs text-gray-600"><input type="checkbox" checked={!!edu.currentlyStudying} onChange={e => setFormData(prev => ({ ...prev, educations: prev.educations.map((item, i) => i === index ? { ...item, currentlyStudying: e.target.checked } : item) }))} /> Currently studying</label>
                        <button type="button" onClick={() => setFormData(prev => ({ ...prev, educations: prev.educations.filter((_, i) => i !== index) }))} className="md:col-span-2 text-left text-xs font-bold text-red-500">Remove education</button>
                      </div>
                    ))}
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 block">Skills (Comma separated)</label>
                    <input type="text" value={formData.skills} onChange={e => setFormData({...formData, skills: e.target.value})} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none" />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Experience</label>
                      <button type="button" onClick={() => setFormData(prev => ({ ...prev, experiences: [...(prev.experiences || []), { title: '', company: '', location: '', startDate: '', endDate: '', current: false, description: '' }].slice(0, 15) }))} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-[#00A3FF]"><Plus size={13} /> Add</button>
                    </div>
                    {(formData.experiences || []).map((exp, index) => (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
                        <input value={exp.title || ''} onChange={e => setFormData(prev => ({ ...prev, experiences: prev.experiences.map((item, i) => i === index ? { ...item, title: e.target.value } : item) }))} placeholder="Job title" className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                        <input value={exp.company || ''} onChange={e => setFormData(prev => ({ ...prev, experiences: prev.experiences.map((item, i) => i === index ? { ...item, company: e.target.value } : item) }))} placeholder="Company" className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                        <input value={exp.location || ''} onChange={e => setFormData(prev => ({ ...prev, experiences: prev.experiences.map((item, i) => i === index ? { ...item, location: e.target.value } : item) }))} placeholder="Location" className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                        <div className="flex gap-2">
                          <input value={exp.startDate || ''} onChange={e => setFormData(prev => ({ ...prev, experiences: prev.experiences.map((item, i) => i === index ? { ...item, startDate: e.target.value } : item) }))} placeholder="Start" className="min-w-0 flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                          <input value={exp.endDate || ''} disabled={exp.current} onChange={e => setFormData(prev => ({ ...prev, experiences: prev.experiences.map((item, i) => i === index ? { ...item, endDate: e.target.value } : item) }))} placeholder="End" className="min-w-0 flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm disabled:opacity-50" />
                        </div>
                        <label className="md:col-span-2 flex items-center gap-2 text-xs text-gray-600"><input type="checkbox" checked={!!exp.current} onChange={e => setFormData(prev => ({ ...prev, experiences: prev.experiences.map((item, i) => i === index ? { ...item, current: e.target.checked } : item) }))} /> Currently working here</label>
                        <textarea value={exp.description || ''} onChange={e => setFormData(prev => ({ ...prev, experiences: prev.experiences.map((item, i) => i === index ? { ...item, description: e.target.value.slice(0, 500) } : item) }))} maxLength={500} rows={2} placeholder="Description" className="md:col-span-2 bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none" />
                        <button type="button" onClick={() => setFormData(prev => ({ ...prev, experiences: prev.experiences.filter((_, i) => i !== index) }))} className="md:col-span-2 text-left text-xs font-bold text-red-500">Remove experience</button>
                      </div>
                    ))}
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Hobbies</label>
                      <button type="button" onClick={() => setFormData(prev => ({ ...prev, hobbies: [...(prev.hobbies || []), ''].slice(0, 20) }))} className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-[#00A3FF]"><Plus size={13} /> Add</button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(formData.hobbies || []).map((hobby, index) => (
                        <div key={index} className="flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1">
                          <input value={hobby} onChange={e => setFormData(prev => ({ ...prev, hobbies: prev.hobbies.map((item, i) => i === index ? e.target.value : item) }))} className="w-28 bg-transparent text-sm outline-none" />
                          <button type="button" onClick={() => setFormData(prev => ({ ...prev, hobbies: prev.hobbies.filter((_, i) => i !== index) }))} className="text-red-500"><X size={12} /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <h3 className="text-sm font-bold text-gray-900">Social Links</h3>
                  {(formData.socialLinks || []).map((link, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input value={link.platform || ''} onChange={e => setFormData(prev => ({ ...prev, socialLinks: prev.socialLinks.map((item, i) => i === index ? { ...item, platform: e.target.value } : item) }))} placeholder="Platform" className="w-36 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm" />
                      <input value={link.url || ''} onChange={e => setFormData(prev => ({ ...prev, socialLinks: prev.socialLinks.map((item, i) => i === index ? { ...item, url: e.target.value } : item) }))} placeholder="https://..." className="min-w-0 flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm" />
                      <button type="button" onClick={() => setFormData(prev => ({ ...prev, socialLinks: prev.socialLinks.filter((_, i) => i !== index) }))} className="p-1 text-red-500"><X size={14} /></button>
                    </div>
                  ))}
                  <button type="button" onClick={() => setFormData(prev => ({ ...prev, socialLinks: [...(prev.socialLinks || []), { platform: '', url: '' }].slice(0, 15) }))} className="flex items-center gap-1 text-xs font-bold text-[#00A3FF]"><Plus size={13} /> Add social link</button>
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

                <button onClick={handleSaveProfile} disabled={isSaving || uploadingImage || uploadingBanner} className="w-full bg-[#00A3FF] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-600 transition shadow-md disabled:opacity-50 mt-4">
                  {isSaving || uploadingImage || uploadingBanner ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  {isSaving ? 'Saving Changes...' : uploadingImage || uploadingBanner ? 'Waiting for image...' : 'Save Changes'}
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

      {showBannerCropper && bannerToCrop && (
        <div className="fixed inset-0 bg-black/80 z-[200] flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-bold text-gray-900">Crop Banner</h3>
              <button
                onClick={() => {
                  setShowBannerCropper(false);
                  setBannerToCrop(null);
                }}
                aria-label="Close banner cropper"
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X size={20} />
              </button>
            </div>
            <div className="relative w-full h-64 bg-gray-900">
              <Cropper
                image={bannerToCrop}
                crop={bannerCrop}
                zoom={bannerZoom}
                aspect={16 / 9}
                showGrid={false}
                onCropChange={setBannerCrop}
                onCropComplete={onBannerCropComplete}
                onZoomChange={setBannerZoom}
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
                <input
                  type="range"
                  value={bannerZoom}
                  min={1}
                  max={3}
                  step={0.1}
                  onChange={(e) => setBannerZoom(Number(e.target.value))}
                  className="w-full accent-[#00A3FF]"
                />
              </div>
              <button
                onClick={handleBannerCropDone}
                disabled={uploadingBanner}
                className="w-full bg-[#00A3FF] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-600 transition disabled:opacity-50"
              >
                {uploadingBanner ? <Loader2 className="animate-spin" size={18} /> : 'Done & Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}