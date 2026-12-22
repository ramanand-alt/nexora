import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2, ArrowLeft, LayoutDashboard, Briefcase, Users,
  Plus, CheckCircle, XCircle, Clock, MapPin, Globe, Mail, Phone,
  ExternalLink, ShieldCheck, FileText, Crown, Settings, Bell,
  Calendar, UserCheck, TrendingUp, Image as ImageIcon, Upload, Loader2,
  RefreshCw, AlertCircle, CalendarDays
} from 'lucide-react';
import { api } from '../lib/api';
import BusinessForm from '../components/BusinessForm';
import EventCreateWizard from '../components/events/EventCreateWizard';
import BusinessPostComposer from '../components/business/BusinessPostComposer';
import PostCard from '../components/PostCard';
import { useAuth } from '../context/AuthContext';

const fadeInUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } };
const staggerContainer = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

export default function Business() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [activeTab, setActiveTab] = useState('Overview');
  const [events, setEvents] = useState([]);
  const [showEventWizard, setShowEventWizard] = useState(false);
  const [businessPosts, setBusinessPosts] = useState([]);
  const [promotingRef, setPromotingRef] = useState(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('Job'); // 'Job' or 'Internship'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  // Form State
  const initialFormState = {
    title: '', category: '', workType: 'Remote', location: '', description: '',
    applicationDeadline: '', postImageUrl: '',
    // Job
    salary: '', experience: '', eligibility: '',
    // Internship
    stipend: '', duration: '', requirements: '', responsibilities: '', recruitmentProcess: ''
  };
  const [jobForm, setJobForm] = useState(initialFormState);

  const fetchDashboard = async () => {
    try {
      const res = await api.getMyBusiness(token);
      if (res.hasBusiness) {
        const businessId = res.business?._id;
        const dashRes = await api.getBusinessDashboard(token, businessId);
        setDashboardData(dashRes);
        try { setEvents(await api.getMyEvents(token, businessId)); } catch { setEvents([]); }
      } else {
        setDashboardData(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [token]);

  useEffect(() => {
    const businessId = dashboardData?.business?._id;
    if (!businessId) return;
    api.getBusinessPosts(businessId, token)
      .then((posts) => setBusinessPosts(posts || []))
      .catch((error) => console.error('Failed to load business posts:', error));
  }, [dashboardData?.business?._id, token]);

  const openModal = (type) => {
    setModalType(type);
    setJobForm({ ...initialFormState, type });
    setShowModal(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const res = await api.uploadBusinessDoc(file, token);
      setJobForm(prev => ({ ...prev, postImageUrl: res.url }));
    } catch (err) {
      alert('Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleBannerUpload = async (e) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select an image');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('Banner must be under 10 MB');
      return;
    }

    setUploadingBanner(true);
    try {
      const upload = await api.uploadBusinessDoc(file, token);
      if (!upload?.url) throw new Error('Image upload did not return a URL');
      const result = await api.updateBusinessBanner(upload.url, token);
      if (!result?.business) throw new Error('Business banner update did not return the updated business');
      setDashboardData((current) =>
        current ? { ...current, business: result.business } : current
      );
    } catch (err) {
      alert(err.message || 'Banner upload failed');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const formattedData = {
        ...jobForm,
        type: modalType,
        businessId: dashboardData?.business?._id,
        requirements: jobForm.requirements ? jobForm.requirements.split(',').map(s => s.trim()) : [],
        responsibilities: jobForm.responsibilities ? jobForm.responsibilities.split(',').map(s => s.trim()) : [],
      };

      await api.createJob(formattedData, token);
      setShowModal(false);
      setJobForm(initialFormState);
      fetchDashboard();
    } catch (err) {
      alert('Failed to create post');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePromote = async (type, refId) => {
    setPromotingRef(`${type}:${refId}`);
    try {
      await api.promoteToPost(type, refId, token, dashboardData?.business?._id);
      alert(`${type === 'job' ? 'Job' : type === 'event' ? 'Event' : 'Business'} promoted to Discover.`);
    } catch (err) {
      alert(err.message || 'Could not promote this item');
    } finally {
      setPromotingRef(null);
    }
  };

  const handleStatusUpdate = async (appId, status) => {
    try {
      await api.updateApplicationStatus(
        appId,
        { status, businessId: dashboardData?.business?._id },
        token
      );
      fetchDashboard();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FE]">
        <div className="w-8 h-8 border-4 border-[#00A3FF] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // --- 1. REGISTRATION FORM (If no business exists) ---
  if (!dashboardData?.business) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] font-sans">
        <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
          <button
            onClick={() => navigate('/home')}
            className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition"
          >
            <ArrowLeft size={20} className="text-gray-700" />
          </button>
          <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Building2 size={20} className="text-[#00A3FF]" /> Register Your Business
          </h1>
        </div>
        {/* Trigger fetchDashboard on success instead of full reload */}
        <BusinessForm onSuccess={() => fetchDashboard()} />
      </div>
    );
  }

  const { business, jobs, applications } = dashboardData;
  const role = dashboardData.role || 'owner';
  const permissions = dashboardData.permissions || ['full'];
  const canManage = (scope) => role === 'owner' || permissions.includes('full') || permissions.includes(scope);
  const isOwner = role === 'owner';

  // --- 2. PENDING / REJECTED STATE (Waiting for Admin Approval) ---
  if (business.status !== 'Verified') {
    return (
      <div className="min-h-screen bg-[#F4F7FE] font-sans flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }} 
          className="bg-white rounded-3xl p-8 max-w-lg w-full text-center shadow-xl border border-gray-100"
        >
          {business.status === 'Rejected' ? (
            <>
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-5 text-red-500">
                <XCircle size={40} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Rejected</h2>
              <p className="text-gray-500 text-sm mb-6 leading-relaxed">
                Unfortunately, your business verification was not approved. Please review your documents and try registering again, or contact support.
              </p>
            </>
          ) : (
            <>
              <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-5 text-amber-500">
                <Clock size={40} className="animate-pulse" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
              <p className="text-gray-500 text-sm mb-6 leading-relaxed">
                Your business profile has been submitted successfully. Our verification team is currently reviewing your documents. This usually takes 24-48 hours.
              </p>
            </>
          )}

          {/* Submission Summary */}
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 text-left mb-6 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Company</span>
              <span className="font-bold text-gray-900">{business.brandName || business.legalName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Application ID</span>
              <span className="font-mono font-bold text-gray-700 text-xs bg-white px-2 py-0.5 rounded border border-gray-200">{business.applicationId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Current Status</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                business.status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {business.status}
              </span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate('/home')}
              className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-200 transition"
            >
              Back to Home
            </button>
            <button
              onClick={fetchDashboard}
              className="flex-1 bg-[#00A3FF] text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition flex items-center justify-center gap-2"
            >
              <RefreshCw size={16} /> Check Status
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // --- 3. VERIFIED DASHBOARD (Admin has approved) ---
  const pendingCount = applications.filter(a => a.status === 'Pending').length;
  const hiredCount = applications.filter(a => a.status === 'Accepted').length;

  const navItems = [
    { id: 'Overview', icon: LayoutDashboard, label: 'Dashboard' },
    ...(canManage('posts') ? [{ id: 'Posts', icon: ImageIcon, label: 'Posts' }] : []),
    ...(isOwner ? [{ id: 'Profile', icon: Building2, label: 'Company Profile' }] : []),
    ...(canManage('jobs') || canManage('internships')
      ? [{ id: 'Jobs', icon: Briefcase, label: 'Jobs & Internships' }]
      : []),
    ...(canManage('events') ? [{ id: 'Events', icon: CalendarDays, label: 'Events' }] : []),
    ...(canManage('applicants') ? [{ id: 'Applicants', icon: Users, label: 'Applicants' }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-20 font-sans">

      {/* HERO SECTION */}
      <div className="relative rounded-b-[32px] sm:rounded-b-[40px] overflow-hidden shadow-lg">
        {business.bannerUrl ? (
          <div className="absolute inset-0">
            <img src={business.bannerUrl} alt="Company banner" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-br from-[#031A4A]/85 via-[#0A1C4F]/80 to-[#003B99]/85" />
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#031A4A] via-[#0A1C4F] to-[#003B99]" />
        )}

        <div className="absolute top-10 right-0 w-48 h-48 sm:w-64 sm:h-64 opacity-20 pointer-events-none">
          <Building2 className="w-full h-full text-white blur-[2px] scale-150 translate-x-10" />
        </div>

        {isOwner && <label
          aria-label="Upload company banner"
          title={uploadingBanner ? 'Uploading banner' : 'Change company banner'}
          className="absolute top-3 right-3 z-30 cursor-pointer flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/30 text-white text-xs font-bold hover:bg-white/25 dark:bg-white/10 dark:border-white/20 dark:hover:bg-white/20 transition disabled:opacity-50"
        >
          {uploadingBanner ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span className="hidden sm:inline">
            {uploadingBanner ? 'Uploading...' : business.bannerUrl ? 'Change Banner' : 'Upload Banner'}
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleBannerUpload}
            disabled={uploadingBanner}
            aria-label="Upload company banner"
          />
        </label>}

        <div className="relative pt-6 sm:pt-8 pb-6 sm:pb-8 px-4">
        <div className="max-w-6xl mx-auto relative z-10">
          {/* Top bar */}
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full border border-white/30 bg-white flex items-center justify-center shrink-0">
                <Building2 size={16} className="text-[#031A4A]" />
              </div>
              <div className="flex flex-col">
                <span className="text-white font-extrabold text-sm sm:text-lg tracking-[0.1em] leading-none">BUSINESS</span>
                <span className="text-[#00A3FF] text-[7px] tracking-[0.3em] font-semibold uppercase mt-1">Dashboard</span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 mr-20 sm:mr-40">
              <button
                onClick={() => navigate('/activities?tab=notifications')}
                className="relative w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm hover:bg-white/20 transition"
              >
                <Bell size={16} className="text-white" />
                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[#031A4A]" />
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
              <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full border-4 border-[#00A3FF] bg-white shadow-[0_0_20px_rgba(0,163,255,0.4)] overflow-hidden flex items-center justify-center">
                {business.logoUrl ? (
                  <img src={business.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <>
                    <Building2 size={28} className="text-gray-300 sm:hidden" />
                    <Building2 size={36} className="text-gray-300 hidden sm:block" />
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 pb-1 min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-white flex items-center gap-1 min-w-0">
                <span className="truncate max-w-[180px] sm:max-w-none">
                  {business.brandName || business.legalName}
                </span>
                {business.status === 'Verified' && (
                  <ShieldCheck size={14} className="text-[#00A3FF] fill-[#00A3FF]/20 shrink-0 sm:w-4 sm:h-4" />
                )}
                {!isOwner && (
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-blue-100">
                    Manager
                  </span>
                )}
              </h1>
              <p className="text-[#00A3FF] text-[11px] sm:text-xs font-semibold mt-0.5 truncate">
                {business.businessCategory || 'Business Account'}
              </p>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => handlePromote('business', business._id)}
                  disabled={promotingRef === `business:${business._id}`}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#0055FF] disabled:opacity-50"
                >
                  {promotingRef === `business:${business._id}` ? <Loader2 size={12} className="animate-spin" /> : <TrendingUp size={12} />}
                  Promote Business
                </button>
              )}

              <div className="flex items-center gap-3 sm:gap-5 mt-2 sm:mt-3">
                <div className="flex flex-col items-center">
                  <span className="text-white font-bold text-xs sm:text-sm">{jobs.length}</span>
                  <span className="text-blue-200 text-[9px] sm:text-[10px] uppercase tracking-wider">Jobs</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-white font-bold text-xs sm:text-sm">{applications.length}</span>
                  <span className="text-blue-200 text-[9px] sm:text-[10px] uppercase tracking-wider">Applicants</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-white font-bold text-xs sm:text-sm">{hiredCount}</span>
                  <span className="text-blue-200 text-[9px] sm:text-[10px] uppercase tracking-wider">Hired</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-amber-300 font-bold text-xs sm:text-sm">{pendingCount}</span>
                  <span className="text-blue-200 text-[9px] sm:text-[10px] uppercase tracking-wider">Pending</span>
                </div>
              </div>
            </div>
          </div>

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-xs text-blue-200 mb-4">
            <span className="flex items-center gap-1"><MapPin size={11} /> {business.district || 'Nepal'}</span>
            <span className="flex items-center gap-1 truncate max-w-[180px]">
              <Mail size={11} className="shrink-0" /> <span className="truncate">{business.companyEmail}</span>
            </span>
            {business.contactNumber && (
              <span className="flex items-center gap-1"><Phone size={11} /> {business.contactNumber}</span>
            )}
          </div>

          {/* NAV BAR */}
          <nav className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-1.5 sm:p-2 flex items-center gap-1 sm:gap-1.5">
            {navItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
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
      </div>

      {/* CONTENT */}
      <div className="max-w-6xl mx-auto px-4 lg:px-8 mt-6">
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial="hidden" animate="visible" variants={staggerContainer}>

            {/* ================= OVERVIEW ================= */}
            {activeTab === 'Overview' && (
              <motion.div variants={fadeInUp} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-6 lg:col-span-2">
                  {canManage('applicants') && (
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-5 pt-5 pb-3 border-b border-gray-100 flex justify-between items-center">
                      <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                        <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Recent Applicants
                      </h2>
                      <button
                        onClick={() => setActiveTab('Applicants')}
                        className="text-xs font-bold text-[#00A3FF] hover:underline"
                      >
                        View All
                      </button>
                    </div>
                    <div className="divide-y divide-gray-50">
                      {applications.slice(0, 4).map(app => (
                        <div key={app._id} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50 transition">
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${app.applicant?.name}`}
                            className="w-9 h-9 rounded-full border border-gray-200 shrink-0"
                            alt="Applicant"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-gray-900 truncate">{app.applicant?.name}</p>
                            <p className="text-[11px] text-gray-500 truncate">
                              Applied for <span className="font-medium text-gray-700">{app.job?.title}</span>
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide shrink-0 ${
                              app.status === 'Accepted'
                                ? 'bg-green-50 text-green-600'
                                : app.status === 'Rejected'
                                ? 'bg-red-50 text-red-600'
                                : 'bg-amber-50 text-amber-600'
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>
                      ))}
                      {applications.length === 0 && (
                        <div className="p-8 text-center text-gray-400 text-sm">No applicants yet.</div>
                      )}
                    </div>
                  </div>
                  )}
                </div>

                <div className="space-y-6">
                  {(canManage('jobs') || canManage('internships')) && (
                  <motion.div
                    variants={fadeInUp}
                    className="bg-gradient-to-br from-[#031A4A] to-[#003B99] rounded-2xl p-5 shadow-lg text-white relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
                    <h3 className="font-bold text-base mb-1 relative z-10 flex items-center gap-2">
                      <TrendingUp size={18} className="text-[#00A3FF]" /> Post an Opening
                    </h3>
                    <p className="text-blue-200 text-xs mb-4 relative z-10">
                      Reach thousands of candidates. Post a new job or internship now.
                    </p>
                    <div className="flex flex-col gap-2 relative z-10">
                      {canManage('jobs') && (
                        <button
                          onClick={() => openModal('Job')}
                          className="w-full bg-[#00A3FF] text-white text-sm font-bold py-2.5 rounded-xl hover:bg-blue-600 transition flex items-center justify-center gap-1.5"
                        >
                          <Plus size={16} /> Post a Job
                        </button>
                      )}
                      {canManage('internships') && (
                        <button
                          onClick={() => openModal('Internship')}
                          className="w-full bg-white/10 border border-white/20 text-white text-sm font-bold py-2.5 rounded-xl hover:bg-white/20 transition flex items-center justify-center gap-1.5"
                        >
                          <Plus size={16} /> Post an Internship
                        </button>
                      )}
                    </div>
                  </motion.div>
                  )}

                  <motion.div variants={fadeInUp} className="text-center">
                    <p className="text-xs text-gray-400 font-medium">
                      {business.createdAt
                        ? `Business since ${new Date(business.createdAt).toLocaleDateString('en-US', {
                            month: 'long',
                            year: 'numeric',
                          })}`
                        : 'New Business Account'}
                    </p>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* ================= POSTS ================= */}
            {activeTab === 'Posts' && (
              <motion.div variants={fadeInUp} className="mx-auto max-w-3xl space-y-4">
                <BusinessPostComposer
                  business={business}
                  token={token}
                  onPosted={(post) => setBusinessPosts((current) => [post, ...current])}
                />
                {businessPosts.length === 0 ? (
                  <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-400">
                    No posts published yet.
                  </div>
                ) : (
                  businessPosts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      currentUser={user}
                      token={token}
                      showVisibilityControl
                      onUpdate={(updated) =>
                        setBusinessPosts((current) =>
                          current.map((item) => item._id === updated._id ? { ...item, ...updated } : item)
                        )
                      }
                      onDelete={(postId) =>
                        setBusinessPosts((current) => current.filter((item) => item._id !== postId))
                      }
                    />
                  ))
                )}
              </motion.div>
            )}

            {/* ================= PROFILE ================= */}
            {activeTab === 'Profile' && (
              <motion.div variants={fadeInUp} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-6 lg:col-span-2">
                  <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                    <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Company Information
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                      <div>
                        <label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Legal Name</label>
                        <p className="text-sm font-medium text-gray-800 mt-1">{business.legalName}</p>
                      </div>
                      <div>
                        <label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Brand Name</label>
                        <p className="text-sm font-medium text-gray-800 mt-1">{business.brandName || '—'}</p>
                      </div>
                      <div>
                        <label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Registration Number</label>
                        <p className="text-sm font-medium text-gray-800 mt-1">{business.registrationNumber}</p>
                      </div>
                      <div>
                        <label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">PAN Number</label>
                        <p className="text-sm font-medium text-gray-800 mt-1">{business.panNumber}</p>
                      </div>
                      <div>
                        <label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">VAT Status</label>
                        <p className="text-sm font-medium text-gray-800 mt-1">
                          {business.isVatRegistered ? `Registered (${business.vatNumber})` : 'Not Registered'}
                        </p>
                      </div>
                      <div>
                        <label className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase tracking-wider">Company Size</label>
                        <p className="text-sm font-medium text-gray-800 mt-1">{business.companySize || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                    <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Contact Details
                    </h2>
                    <div className="space-y-4">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                          <Mail size={20} className="text-blue-600" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-gray-900 break-all">{business.companyEmail}</h4>
                          <p className="text-xs text-gray-500">Contact Email</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                          <Phone size={20} className="text-green-600" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-gray-900">{business.contactNumber || '—'}</h4>
                          <p className="text-xs text-gray-500">Contact Phone</p>
                        </div>
                      </div>
                      {business.website && (
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                            <Globe size={20} className="text-purple-600" />
                          </div>
                          <div className="min-w-0">
                            <a
                              href={business.website}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm font-bold text-[#00A3FF] hover:underline flex items-center gap-1 break-all"
                            >
                              {business.website} <ExternalLink size={12} className="shrink-0" />
                            </a>
                            <p className="text-xs text-gray-500">Website</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
                    <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> About Company
                    </h2>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {business.description || 'No description provided.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  <motion.div variants={fadeInUp} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                    <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <MapPin size={18} className="text-[#00A3FF]" /> Address
                    </h2>
                    <p className="text-sm leading-relaxed text-gray-600">
                      {business.fullAddress ||
                        `${business.tole || ''}, ${business.municipality || ''}, ${business.district || ''}, ${
                          business.province || ''
                        }, ${business.country || 'Nepal'}`}
                    </p>
                  </motion.div>

                  <motion.div
                    variants={fadeInUp}
                    className="bg-gradient-to-br from-[#031A4A] to-[#003B99] rounded-2xl p-5 shadow-lg text-white relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
                    <h3 className="font-bold text-base mb-1 relative z-10 flex items-center gap-2">
                      <ShieldCheck size={18} className="text-[#FFD700]" /> Verification
                    </h3>
                    <p className="text-blue-200 text-xs mb-4 relative z-10">
                      {business.status === 'Verified'
                        ? 'Your business is fully verified.'
                        : 'Verify your business to build trust.'}
                    </p>
                    <div className="bg-white/10 border border-white/20 rounded-xl p-3 flex items-center justify-between relative z-10">
                      <span className="font-mono text-xs tracking-widest font-bold uppercase">
                        {business.status || 'PENDING'}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-1 rounded-lg ${
                          business.status === 'Verified'
                            ? 'bg-green-500/20 text-green-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {business.status === 'Verified' ? 'Active' : 'Review'}
                      </span>
                    </div>
                  </motion.div>

                  <motion.div variants={fadeInUp} className="text-center">
                    <p className="text-xs text-gray-400 font-medium">
                      {business.createdAt
                        ? `Business since ${new Date(business.createdAt).toLocaleDateString('en-US', {
                            month: 'long',
                            year: 'numeric',
                          })}`
                        : 'New Business Account'}
                    </p>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* ================= EVENTS ================= */}
            {activeTab === 'Events' && (
              <motion.div variants={fadeInUp} className="space-y-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Events
                  </h2>
                  {canManage('events') && (
                    <button
                      onClick={() => setShowEventWizard(true)}
                      className="bg-[#00A3FF] text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                    >
                      <Plus size={16} /> Create Event
                    </button>
                  )}
                </div>
                {events.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 text-center text-gray-400 border border-gray-100">
                    No events created yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {events.map((event) => (
                      <div
                        key={event._id}
                        className="bg-white rounded-2xl p-4 border border-gray-100 text-left hover:shadow-md transition"
                      >
                        <p className="text-[10px] font-bold uppercase text-[#00A3FF]">{event.eventType}</p>
                        <h3 className="font-bold text-gray-900 mt-1">{event.title}</h3>
                        <p className="text-xs text-gray-500 mt-2">{event.status} • {event.eventStart ? new Date(event.eventStart).toLocaleDateString() : 'Date not set'}</p>
                        <div className="mt-3 flex items-center justify-between">
                          <button type="button" onClick={() => navigate(`/events/${event._id}/manage`)} className="text-[11px] font-bold text-gray-600 hover:underline">Manage</button>
                          <button
                            type="button"
                            onClick={() => handlePromote('event', event._id)}
                            disabled={promotingRef === `event:${event._id}`}
                            className="flex items-center gap-1 text-[11px] font-bold text-[#00A3FF] disabled:opacity-50"
                          >
                            {promotingRef === `event:${event._id}` ? <Loader2 size={12} className="animate-spin" /> : <TrendingUp size={12} />}
                            Promote
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* ================= JOBS & INTERNSHIPS ================= */}
            {activeTab === 'Jobs' && (
              <motion.div variants={fadeInUp} className="space-y-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> Manage Postings
                  </h2>
                  <div className="flex gap-2">
                    {canManage('jobs') && <button
                      onClick={() => openModal('Job')}
                      className="bg-[#00A3FF] text-white px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:bg-blue-600 transition shadow-md"
                    >
                      <Plus size={14} /> Post Job
                    </button>}
                    {canManage('internships') && <button
                      onClick={() => openModal('Internship')}
                      className="bg-[#031A4A] text-white px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:bg-[#003B99] transition shadow-md"
                    >
                      <Plus size={14} /> Post Internship
                    </button>}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {jobs.map(job => (
                    <div
                      key={job._id}
                      className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between"
                    >
                      {job.postImageUrl && (
                        <img src={job.postImageUrl} alt={job.title} className="w-full h-32 object-cover" />
                      )}
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start mb-2 gap-2">
                            <h3 className="font-bold text-gray-900 text-sm sm:text-base">{job.title}</h3>
                            <span
                              className={`text-[9px] font-bold px-2 py-1 rounded-md uppercase tracking-wide shrink-0 ${
                                job.type === 'Job'
                                  ? 'bg-blue-50 text-blue-600'
                                  : 'bg-purple-50 text-purple-600'
                              }`}
                            >
                              {job.type}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 flex items-center gap-1.5 mb-2">
                            <MapPin size={11} /> {job.location} • {job.workType}
                          </p>
                          <p className="text-xs text-gray-600 line-clamp-2 mb-3">{job.description}</p>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-gray-50 mt-auto">
                          <span
                            className={`text-[11px] font-bold ${
                              job.status === 'Open' ? 'text-green-500' : 'text-red-500'
                            }`}
                          >
                            ● {job.status}
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handlePromote('job', job._id)}
                              disabled={promotingRef === `job:${job._id}`}
                              className="flex items-center gap-1 text-[11px] font-bold text-[#00A3FF] disabled:opacity-50"
                            >
                              {promotingRef === `job:${job._id}` ? <Loader2 size={12} className="animate-spin" /> : <TrendingUp size={12} />}
                              Promote
                            </button>
                            <button className="text-[11px] font-bold text-red-500 hover:underline">Close</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {jobs.length === 0 && (
                    <div className="md:col-span-2 text-center py-10 bg-white rounded-2xl border border-gray-100">
                      <p className="text-gray-500 text-sm">You haven't posted any jobs or internships yet.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ================= APPLICANTS ================= */}
            {activeTab === 'Applicants' && (
              <motion.div variants={fadeInUp} className="space-y-3">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#00A3FF] rounded-full block"></span> All Job Applicants
                </h2>
                {applications.map(app => (
                  <div key={app._id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3">
                      <img
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${app.applicant?.name}`}
                        className="w-11 h-11 sm:w-14 sm:h-14 rounded-full border-2 border-gray-100 shrink-0"
                        alt="Applicant"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-gray-900 text-sm sm:text-base truncate">
                          {app.applicant?.name}
                        </h3>
                        <p className="text-[11px] sm:text-sm text-gray-500 truncate">
                          Applied for:{' '}
                          <span className="font-semibold text-[#00A3FF]">{app.job?.title}</span>
                        </p>
                        <p className="text-[10px] text-gray-400">{app.applicant?.occupation || 'Candidate'}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-3 pt-3 border-t border-gray-50">
                      {app.resumeUrl && (
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg text-[11px] font-bold hover:bg-gray-200 transition flex items-center gap-1"
                        >
                          <FileText size={12} /> Resume
                        </a>
                      )}
                      <button
                        onClick={() => handleStatusUpdate(app._id, 'Accepted')}
                        className="bg-green-50 text-green-600 px-3 py-1.5 rounded-lg text-[11px] font-bold hover:bg-green-100 flex items-center gap-1 transition"
                      >
                        <CheckCircle size={12} /> Accept
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(app._id, 'Rejected')}
                        className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-[11px] font-bold hover:bg-red-100 flex items-center gap-1 transition"
                      >
                        <XCircle size={12} /> Reject
                      </button>
                      <button className="bg-purple-50 text-purple-600 px-3 py-1.5 rounded-lg text-[11px] font-bold hover:bg-purple-100 flex items-center gap-1 transition">
                        <Clock size={12} /> Interview
                      </button>
                    </div>
                  </div>
                ))}
                {applications.length === 0 && (
                  <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
                    <p className="text-gray-500 text-sm">No applications received yet.</p>
                  </div>
                )}
              </motion.div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>

      {/* ============ DYNAMIC JOB / INTERNSHIP MODAL ============ */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-lg sm:text-2xl font-bold text-gray-900">Post a New {modalType}</h2>
                <p className="text-xs sm:text-sm text-gray-500">Fill out the details below.</p>
              </div>
              {jobForm.postImageUrl && (
                <img src={jobForm.postImageUrl} alt="Preview" className="w-12 h-12 rounded-lg object-cover border" />
              )}
            </div>

            <form onSubmit={handleCreateJob} className="space-y-4">
              {/* Common Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Title *</label>
                  <input
                    required
                    placeholder={`e.g. Senior ${modalType}`}
                    value={jobForm.title}
                    onChange={e => setJobForm({ ...jobForm, title: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Category *</label>
                  <input
                    required
                    placeholder="e.g. Engineering, Marketing"
                    value={jobForm.category}
                    onChange={e => setJobForm({ ...jobForm, category: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Work Type *</label>
                  <select
                    value={jobForm.workType}
                    onChange={e => setJobForm({ ...jobForm, workType: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                  >
                    <option value="Remote">Remote</option>
                    <option value="On-site">On-site</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Location *</label>
                  <input
                    required
                    placeholder="Kathmandu"
                    value={jobForm.location}
                    onChange={e => setJobForm({ ...jobForm, location: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Deadline *</label>
                  <input
                    required
                    type="date"
                    value={jobForm.applicationDeadline}
                    onChange={e => setJobForm({ ...jobForm, applicationDeadline: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Short Description *</label>
                <textarea
                  required
                  placeholder="Describe the role..."
                  value={jobForm.description}
                  onChange={e => setJobForm({ ...jobForm, description: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none resize-none"
                  rows="2"
                ></textarea>
              </div>

              {/* Conditional Fields for JOB */}
              {modalType === 'Job' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-blue-50/50 p-3 rounded-xl border border-blue-100">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Salary</label>
                    <input
                      placeholder="e.g. Rs. 50,000 - 80,000"
                      value={jobForm.salary}
                      onChange={e => setJobForm({ ...jobForm, salary: e.target.value })}
                      className="w-full bg-white border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Experience</label>
                    <input
                      placeholder="e.g. 2-3 Years"
                      value={jobForm.experience}
                      onChange={e => setJobForm({ ...jobForm, experience: e.target.value })}
                      className="w-full bg-white border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Eligibility</label>
                    <input
                      placeholder="e.g. Bachelor's Degree in CS"
                      value={jobForm.eligibility}
                      onChange={e => setJobForm({ ...jobForm, eligibility: e.target.value })}
                      className="w-full bg-white border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Conditional Fields for INTERNSHIP */}
              {modalType === 'Internship' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-purple-50/50 p-3 rounded-xl border border-purple-100">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Stipend</label>
                    <input
                      placeholder="e.g. Rs. 10,000/month"
                      value={jobForm.stipend}
                      onChange={e => setJobForm({ ...jobForm, stipend: e.target.value })}
                      className="w-full bg-white border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Duration</label>
                    <input
                      placeholder="e.g. 3 Months"
                      value={jobForm.duration}
                      onChange={e => setJobForm({ ...jobForm, duration: e.target.value })}
                      className="w-full bg-white border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">
                      Requirements (comma separated)
                    </label>
                    <input
                      placeholder="React, Git"
                      value={jobForm.requirements}
                      onChange={e => setJobForm({ ...jobForm, requirements: e.target.value })}
                      className="w-full bg-white border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">
                      Responsibilities (comma separated)
                    </label>
                    <input
                      placeholder="Build UI, Fix bugs"
                      value={jobForm.responsibilities}
                      onChange={e => setJobForm({ ...jobForm, responsibilities: e.target.value })}
                      className="w-full bg-white border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">
                      Recruitment Process
                    </label>
                    <input
                      placeholder="e.g. CV Screening -> Interview"
                      value={jobForm.recruitmentProcess}
                      onChange={e => setJobForm({ ...jobForm, recruitmentProcess: e.target.value })}
                      className="w-full bg-white border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-[#00A3FF] outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Image Upload */}
              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Post Image</label>
                <div className="flex items-center gap-4">
                  <label className="cursor-pointer bg-gray-50 border border-gray-200 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-gray-100 transition">
                    {uploadingImage ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
                    {uploadingImage ? 'Uploading...' : 'Upload Image'}
                    <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-[#00A3FF] text-white hover:bg-blue-600 shadow-md transition flex items-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
                  Post {modalType}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      {showEventWizard && (
        <EventCreateWizard
          businessId={business._id}
          onClose={() => setShowEventWizard(false)}
          onCreated={async () => {
            try { setEvents(await api.getMyEvents(token, business._id)); } catch { /* keep existing list */ }
          }}
        />
      )}
    </div>
  );
}