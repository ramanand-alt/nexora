import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import GoogleLoginButton from '../components/GoogleLoginButton';
import { api } from '../lib/api';

// ---------- Animation variants (shared style) ----------
const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.6 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.7 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.9, type: 'spring', bounce: 0.4 },
  },
};

const slideInRight = {
  hidden: { opacity: 0, x: 60 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.9, ease: 'easeOut' } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12, delayChildren: 0.2 } },
};

// ---------- Animated Logo (reusable in both pages) ----------
function AnimatedLogo({ size = 'md' }) {
  const dims =
    size === 'lg'
      ? 'w-[300px] h-[300px]'
      : size === 'md'
      ? 'w-[180px] h-[180px]'
      : 'w-[120px] h-[120px]';

  return (
    <motion.div variants={scaleIn} className={`relative ${dims}`}>
      {/* Outer glow */}
      <div className="absolute inset-0 rounded-full bg-[#00A3FF]/20 blur-3xl scale-150 pointer-events-none" />

      {/* Main circular frame */}
      <div
        className={`relative ${dims} rounded-full border-[3px] border-[#00A3FF] shadow-[0_0_50px_rgba(0,163,255,0.45)] flex items-center justify-center bg-[#0A1C4F] overflow-hidden z-20`}
      >
        <img
          src="/logo.png"
          alt="Nexora Logo"
          className="w-[92%] h-[92%] object-contain drop-shadow-[0_0_25px_rgba(0,163,255,0.8)]"
        />

        {/* Orbital ring 1 */}
        <motion.div
          animate={{ rotate: [20, 25, 20] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-[130%] h-[55%] border-[1.5px] border-[#00A3FF]/40 rounded-[100%] pointer-events-none"
        />
        {/* Orbital ring 2 */}
        <motion.div
          animate={{ rotate: [20, 12, 20] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-[150%] h-[70%] border border-[#00A3FF]/20 rounded-[100%] pointer-events-none"
        />
      </div>

      {/* Floating dot accents */}
      <motion.span
        animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute -top-2 -right-2 w-2.5 h-2.5 rounded-full bg-[#00A3FF] shadow-[0_0_12px_#00A3FF]"
      />
      <motion.span
        animate={{ y: [0, 8, 0], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 4, repeat: Infinity, delay: 0.5 }}
        className="absolute -bottom-3 -left-3 w-2 h-2 rounded-full bg-[#00A3FF] shadow-[0_0_10px_#00A3FF]"
      />
    </motion.div>
  );
}

// ---------- Eye icons ----------
const EyeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

// ---------- Page ----------
export default function Login() {
  const { login, restoreSession, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // 👈 new state
  const [reactivationState, setReactivationState] = useState(() => {
    const data = location.state?.reactivation;
    return data?.token
      ? {
          token: data.token,
          deletionPending: Boolean(data.deletionPending),
          deletionInfo: data.deletionInfo || null,
        }
      : null;
  });

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleDeactivatedLogin = useCallback((data) => {
    if (!data?.token) {
      setError('Could not start account reactivation. Please sign in again.');
      return;
    }
    setError('');
    setReactivationState({
      token: data.token,
      deletionPending: Boolean(data.deletionPending),
      deletionInfo: data.deletionInfo || null,
    });
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const authenticatedUser = await login(form.email, form.password);
      if (
        authenticatedUser?.mandatorySinceStart &&
        authenticatedUser?.needsProfileCompletion
      ) {
        navigate('/complete-profile', { replace: true });
      } else {
        navigate(location.state?.from || '/home', { replace: true });
      }
    } catch (err) {
      if (err?.data?.deactivated) {
        handleDeactivatedLogin(err.data);
      } else {
        setError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reactivateAccount = async () => {
    if (!reactivationState?.token) return;
    setSubmitting(true);
    setError('');
    let reactivated = false;
    try {
      const { token } = await api.reactivateAccount(reactivationState.token);
      reactivated = true;
      setReactivationState(null);
      const authenticatedUser = await restoreSession(token);
      navigate(
        authenticatedUser?.mandatorySinceStart && authenticatedUser?.needsProfileCompletion
          ? '/complete-profile'
          : '/home',
        { replace: true }
      );
    } catch (err) {
      if (reactivated || err.status === 410) setReactivationState(null);
      setError(err.message || 'Could not reactivate account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#020B2D] text-white relative overflow-hidden flex items-center justify-center px-4 py-8">
      {/* ===== Background FX ===== */}
      <div className="absolute top-0 left-0 w-full h-[55vh] bg-gradient-to-b from-[#061B50] to-transparent pointer-events-none z-0" />
      <div className="absolute top-[10%] -right-20 w-[400px] h-[400px] bg-[#003B99]/30 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="absolute bottom-[10%] -left-20 w-[350px] h-[350px] bg-[#00A3FF]/10 rounded-full blur-[120px] pointer-events-none z-0" />

      {/* Bottom blue wave */}
      <div className="absolute bottom-0 left-0 w-full h-[120px] overflow-hidden pointer-events-none z-0">
        <div className="absolute -bottom-10 -left-10 w-[120%] h-[150px] bg-[#003B99] rounded-t-[100%] transform rotate-2" />
        <div className="absolute -bottom-16 left-0 w-[110%] h-[120px] bg-gradient-to-t from-[#00A3FF]/20 to-transparent rounded-t-[50%] scale-x-110" />
      </div>

      {/* ===== Main Card ===== */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
        className="relative z-10 w-full max-w-5xl bg-[#061B50]/70 backdrop-blur-2xl border border-[#00A3FF]/20 rounded-3xl shadow-[0_20px_80px_rgba(0,0,0,0.5)] overflow-hidden grid md:grid-cols-2"
      >
        {/* ========== LEFT: Brand panel (desktop only) ========== */}
        <div className="hidden md:flex flex-col items-center justify-center p-10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A1C4F] via-[#061B50] to-[#020B2D]" />
          <div className="absolute -top-10 -left-10 w-[200px] h-[200px] bg-[#00A3FF]/20 rounded-full blur-[80px]" />

          <motion.div variants={slideInRight} className="relative z-10 flex flex-col items-center">
            <AnimatedLogo size="lg" />

            <motion.h2
              variants={fadeInUp}
              className="mt-10 text-3xl font-extrabold tracking-[0.15em] text-transparent bg-clip-text bg-gradient-to-b from-white via-blue-100 to-[#00A3FF] drop-shadow-[0_0_15px_rgba(0,163,255,0.5)]"
            >
              NEXORA
            </motion.h2>

            <motion.div variants={fadeInUp} className="flex items-center gap-3 mt-3">
              <div className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#00A3FF]/60" />
              <span className="text-[#00A3FF] text-[10px] tracking-[0.35em] font-semibold uppercase">
                by Riseup-Tech
              </span>
              <div className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#00A3FF]/60" />
            </motion.div>

            <motion.p
              variants={fadeInUp}
              className="mt-6 text-center text-sm text-gray-300 max-w-xs leading-relaxed"
            >
              One Platform. Endless{' '}
              <span className="text-[#00A3FF] font-semibold">Opportunities.</span>{' '}
              Welcome back — let's pick up where you left off.
            </motion.p>
          </motion.div>
        </div>

        {/* ========== RIGHT: Form ========== */}
        <motion.div variants={fadeIn} className="p-8 md:p-10 flex flex-col justify-center">
          {/* Mobile-only logo */}
          <div className="md:hidden flex justify-center mb-6">
            <AnimatedLogo size="md" />
          </div>

          {/* Header */}
          <motion.div variants={fadeInUp} className="mb-8 text-center md:text-left">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              Welcome <span className="text-[#00A3FF]">back</span>
            </h1>
            <p className="text-gray-400 text-sm">Sign in to continue to Nexora</p>
          </motion.div>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 text-sm bg-red-500/10 border border-red-500/40 text-red-300 rounded-xl px-4 py-3"
            >
              {error}
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={onSubmit} className="space-y-5">
            <motion.div variants={fadeInUp}>
              <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">
                Email
              </label>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={onChange}
                className="w-full bg-[#0A1C4F]/80 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 outline-none transition focus:border-[#00A3FF] focus:shadow-[0_0_0_3px_rgba(0,163,255,0.15)]"
              />
            </motion.div>

            {/* Password with show/hide toggle */}
            <motion.div variants={fadeInUp}>
              <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={onChange}
                  className="w-full bg-[#0A1C4F]/80 border border-white/10 rounded-xl px-4 py-3 pr-12 text-white placeholder-gray-500 outline-none transition focus:border-[#00A3FF] focus:shadow-[0_0_0_3px_rgba(0,163,255,0.15)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#00A3FF] transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </motion.div>

            <motion.button
              variants={fadeInUp}
              type="submit"
              disabled={submitting}
              whileHover={{ scale: submitting ? 1 : 1.02 }}
              whileTap={{ scale: submitting ? 1 : 0.98 }}
              className="w-full flex items-center justify-center gap-3 py-3.5 rounded-full bg-gradient-to-r from-blue-600 to-[#00A3FF] font-semibold text-white shadow-[0_0_25px_rgba(0,163,255,0.4)] disabled:opacity-60 disabled:cursor-not-allowed transition"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign In
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </>
              )}
            </motion.button>
          </form>

          {/* Divider */}
          <motion.div variants={fadeInUp} className="flex items-center gap-4 my-7">
            <div className="flex-1 h-[1px] bg-white/10" />
            <span className="text-[10px] uppercase tracking-widest text-gray-500">
              or
            </span>
            <div className="flex-1 h-[1px] bg-white/10" />
          </motion.div>

          <motion.div variants={fadeInUp} className="mb-7">
            <GoogleLoginButton onDeactivated={handleDeactivatedLogin} />
          </motion.div>

          {/* Signup link */}
          <motion.p
            variants={fadeInUp}
            className="text-center text-sm text-gray-400"
          >
            Don't have an account?{' '}
            <Link
              to="/signup"
              className="text-[#00A3FF] font-semibold hover:text-white transition-colors"
            >
              Sign up
            </Link>
          </motion.p>
        </motion.div>
      </motion.div>
      {reactivationState && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reactivation-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 text-gray-900 shadow-2xl"
          >
            <div className="mb-4 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-2xl font-bold text-amber-500">
                !
              </div>
              <h2 id="reactivation-title" className="text-lg font-bold">
                {reactivationState.deletionPending
                  ? 'Account Scheduled for Deletion'
                  : 'Account Deactivated'}
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                {reactivationState.deletionPending
                  ? `Your account is scheduled for deletion on ${
                      reactivationState.deletionInfo?.scheduledFor
                        ? new Date(reactivationState.deletionInfo.scheduledFor).toLocaleDateString()
                        : 'the displayed deadline'
                    }${
                      Number.isFinite(reactivationState.deletionInfo?.daysLeft)
                        ? ` (${reactivationState.deletionInfo.daysLeft} day(s) remaining)`
                        : ''
                    }. Reactivate before then to cancel deletion.`
                  : 'Your account is deactivated. Reactivate it to restore access.'}
              </p>
            </div>
            {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" role="alert">{error}</p>}
            <div className="mt-6 flex gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setReactivationState(null);
                  setError('');
                  setForm({ email: '', password: '' });
                  logout();
                  navigate('/login', { replace: true, state: null });
                }}
                className="flex-1 rounded-xl bg-gray-100 py-3 text-sm font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
              >
                Log Out
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={reactivateAccount}
                className="flex-1 rounded-xl bg-[#00A3FF] py-3 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-50"
              >
                {submitting ? 'Reactivating…' : 'Reactivate Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}