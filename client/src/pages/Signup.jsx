
import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Sparkles,
  Eye,
  EyeOff,
  MapPin,
  User,
  CalendarDays,
} from 'lucide-react';

import TermsAndConditions from '../components/TermsAndConditions';
import PrivacyPolicy from '../components/PrivacyPolicy';
import GoogleLoginButton from '../components/GoogleLoginButton';
import DobSelect from '../components/DobSelect';

// ================= ANIMATIONS =================

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4 },
  },
};

const slideVariants = {
  enter: (direction) => ({
    x: direction > 0 ? 50 : -50,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction < 0 ? 50 : -50,
    opacity: 0,
  }),
};

// ================= ANIMATED LOGO =================

function AnimatedLogo({ size = 'md' }) {
  const dims =
    size === 'md'
      ? 'w-[120px] h-[120px]'
      : 'w-[200px] h-[200px]';

  return (
    <motion.div
      variants={fadeInUp}
      className={`relative ${dims} mx-auto`}
    >
      <div className="absolute inset-0 rounded-full bg-[#00A3FF]/20 blur-2xl scale-150" />

      <div
        className={`relative ${dims} rounded-full border-2 border-[#00A3FF] shadow-[0_0_30px_rgba(0,163,255,0.4)] flex items-center justify-center bg-[#0A1C4F] z-20 overflow-hidden`}
      >
        <img
          src="/logo.png"
          alt="Nexora Logo"
          className="w-[92%] h-[92%] object-contain"
        />

        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="absolute w-[130%] h-[60%] border border-[#00A3FF]/40 rounded-[100%]"
        />

        <motion.div
          animate={{ rotate: -360 }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="absolute w-[150%] h-[80%] border border-[#00A3FF]/20 rounded-[100%]"
        />
      </div>
    </motion.div>
  );
}

// ================= MAIN SIGNUP =================

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const handleDeactivatedLogin = useCallback((data) => {
    if (!data?.token) return;
    navigate('/login', {
      replace: true,
      state: { reactivation: data },
    });
  }, [navigate]);

  // ================= STATES =================

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  // ================= FORM DATA =================

  const [formData, setFormData] = useState({
    // Basic Information
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    mobile: '',

    // Personal Information
    gender: '',
    dob: '',

    // Address Information
    country: '',
    province: '',
    district: '',
    municipality: '',
    tole: '',

    // Professional Information
    education: '',
    occupation: '',
    skills: '',
    company: '',
    website: '',

    // Email Verification
    otp: '',

    // Referral
    referralCode: '',
  });

  // ================= HANDLE CHANGE =================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'email' ? { otp: '' } : {}),
    }));
    if (name === 'firstName' || name === 'lastName') setError('');
    if (name === 'email') setIsOtpVerified(false);
  };

  // ================= NAVIGATION =================

  const nextStep = () => {
    setError('');
    setSuccessMsg('');
    setDirection(1);
    setStep((s) => Math.min(s + 1, 5));
  };

  const prevStep = () => {
    setError('');
    setSuccessMsg('');
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 1));
  };

  // ================= STEP 1 VALIDATION =================

  const validateStep1 = () => {
    const invalidNames = [];
    if (formData.firstName.trim().length < 3) invalidNames.push('first name');
    if (formData.lastName.trim().length < 3) invalidNames.push('last name');

    if (invalidNames.length) {
      const names = invalidNames.join(' and ');
      setError(`Please enter a valid ${names}.`);
      return false;
    }

    if (
      !formData.email.trim() ||
      !formData.password ||
      !formData.mobile.trim()
    ) {
      setError('Please fill all basic fields, including your mobile number.');
      return false;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return false;
    }

    if (!acceptedTerms) {
      setError(
        'Please accept the Terms & Conditions to continue.'
      );
      return false;
    }

    return true;
  };

  // ================= STEP 2 VALIDATION =================

  const validateStep2 = () => {
    if (!formData.gender) {
      setError('Please select your gender.');
      return false;
    }

    if (!formData.dob) {
      setError('Please select your date of birth.');
      return false;
    }

    const selectedDate = new Date(`${formData.dob}T00:00:00`);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate >= new Date(new Date().toDateString())
    ) {
      setError('Please select a valid date of birth.');
      return false;
    }

    const addressFields = [
      { value: formData.country, label: 'Country' },
      { value: formData.province, label: 'Province / State' },
      { value: formData.district, label: 'District' },
      {
        value: formData.municipality,
        label: 'Municipality / Rural Municipality',
      },
      { value: formData.tole, label: 'Tole / Street' },
    ];

    for (const field of addressFields) {
      if (!field.value.trim()) {
        setError(`Please enter your ${field.label}.`);
        return false;
      }
    }

    return true;
  };

  // ================= NEXT BUTTON =================

  const handleNextClick = async () => {
    if (step === 1 && !validateStep1()) return;

    if (step === 2 && !validateStep2()) return;

    if (step === 4) {
      if (!/^\d{6}$/.test(formData.otp)) {
        setError('Please enter a valid 6-digit OTP.');
        return;
      }

      if (!isOtpVerified) {
        setIsVerifyingOtp(true);
        setError('');
        setSuccessMsg('');
        try {
          await api.verifyOTP(formData.email, formData.otp);
          setIsOtpVerified(true);
          nextStep();
        } catch (err) {
          setError(err.message || 'Invalid or expired OTP');
        } finally {
          setIsVerifyingOtp(false);
        }
        return;
      }
    }

    nextStep();
  };

  // ================= SEND OTP =================

  const handleSendOtp = async () => {
    if (!formData.email.trim() || !formData.mobile.trim()) {
      setError('Email or mobile number is missing. Go back to step 1.');
      return;
    }

    setIsSendingOtp(true);
    setError('');
    setSuccessMsg('');

    try {
      await api.requestOTP(formData.email, formData.mobile);
      setIsOtpVerified(false);
      setFormData((prev) => ({ ...prev, otp: '' }));

      setSuccessMsg(
        `OTP sent successfully to ${formData.email.trim()}. Check your inbox!`
      );
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // ================= COMPLETE ADDRESS =================

  const getCompleteAddress = () => {
    return [
      formData.tole,
      formData.municipality,
      formData.district,
      formData.province,
      formData.country,
    ]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(', ');
  };

  // ================= FINAL SUBMIT =================

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError('');

    try {
      const formattedData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        mobile: formData.mobile.trim(),
        otp: formData.otp,

        // Personal Information
        gender: formData.gender,
        dob: formData.dob,

        // Complete address saved as one string
        address: getCompleteAddress(),
        country: formData.country.trim(),
        province: formData.province.trim(),
        district: formData.district.trim(),
        municipality: formData.municipality.trim(),
        tole: formData.tole.trim(),

        // Professional Information
        education: formData.education || undefined,
        occupation: formData.occupation || undefined,
        company: formData.company || undefined,
        website: formData.website || undefined,

        // Referral
        referralCode: formData.referralCode || undefined,

        // Skills Array
        skills: formData.skills
          ? formData.skills
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      };

      const registeredUser = await signup(formattedData);
      navigate(
        registeredUser?.mandatorySinceStart && registeredUser?.needsProfileCompletion
          ? '/complete-profile'
          : '/home',
        { replace: true }
      );

    } catch (err) {
      console.error('Signup Error Details:', err);

      setError(
        err.message || 'Signup failed. Please check the fields.'
      );

    } finally {
      setIsSubmitting(false);
    }
  };

  // ================= REUSABLE INPUT CLASS =================

  const inputClass =
    'w-full bg-[#0A1C4F] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#00A3FF] transition';

  // ================= UI =================

  return (
    <div className="min-h-[100dvh] bg-[#020B2D] text-white relative overflow-hidden flex items-center justify-center px-4 py-8 md:py-12">

      {/* Background FX */}

      <div className="absolute top-0 left-0 w-full h-[55vh] bg-gradient-to-b from-[#061B50] to-transparent pointer-events-none z-0" />

      <div className="absolute top-[10%] -left-20 w-[400px] h-[400px] bg-[#003B99]/30 rounded-full blur-[120px] pointer-events-none z-0" />

      <div className="absolute bottom-[10%] -right-20 w-[350px] h-[350px] bg-[#00A3FF]/10 rounded-full blur-[120px] pointer-events-none z-0" />

      {/* Main Card */}

      <motion.div
        initial="hidden"
        animate="visible"
        variants={fadeInUp}
        className="relative z-10 w-full max-w-5xl bg-[#061B50]/70 backdrop-blur-2xl border border-[#00A3FF]/20 rounded-3xl shadow-[0_20px_80px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col md:flex-row"
      >

        {/* LEFT BRANDING PANEL */}

        <div className="hidden md:flex w-[40%] bg-[#031A4A] p-10 flex-col justify-center relative overflow-hidden border-r border-[#00A3FF]/20">

          <div className="absolute inset-0 bg-gradient-to-b from-[#0A1C4F]/50 to-transparent pointer-events-none" />

          <div className="relative z-10 text-center space-y-6">

            <AnimatedLogo size="lg" />

            <div className="space-y-2">

              <h2 className="text-3xl font-extrabold tracking-[0.15em] text-transparent bg-clip-text bg-gradient-to-b from-white via-blue-100 to-[#00A3FF] drop-shadow-[0_0_15px_rgba(0,163,255,0.5)]">
                NEXORA
              </h2>

              <div className="flex items-center justify-center gap-3">
                <div className="h-[1px] w-8 bg-gradient-to-r from-transparent to-[#00A3FF]/60" />

                <span className="text-[#00A3FF] text-[10px] tracking-[0.3em] font-semibold uppercase">
                  by Riseup-Tech
                </span>

                <div className="h-[1px] w-8 bg-gradient-to-l from-transparent to-[#00A3FF]/60" />
              </div>

            </div>

            <p className="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">
              Join the fastest growing platform. Create your account to unlock endless opportunities.
            </p>

          </div>
        </div>

        {/* RIGHT FORM PANEL */}

        <div className="w-full md:w-[60%] flex flex-col relative">

          {/* Progress Bar */}

          <div className="w-full h-1.5 bg-[#0A1C4F] flex">
            {[1, 2, 3, 4, 5].map((s) => (
              <div
                key={s}
                className={`flex-1 transition-all duration-500 ${
                  step >= s
                    ? 'bg-gradient-to-r from-blue-500 to-[#00A3FF]'
                    : 'bg-transparent'
                }`}
              />
            ))}
          </div>

          <div className="p-6 sm:p-8 md:p-10 flex-1 flex flex-col justify-between">

            {/* Mobile Logo */}

            <div className="md:hidden mb-6">
              <AnimatedLogo size="md" />
            </div>

            {/* Heading */}

            <div className="mb-6">
              <h1 className="text-2xl md:text-3xl font-bold">
                Create Account
              </h1>

              <p className="text-gray-400 text-sm mt-1">
                Step {step} of 5
              </p>
            </div>

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="mb-4 text-xs bg-red-500/10 border border-red-500/40 text-red-300 rounded-lg px-3 py-2 text-center"
              >
                {error}
              </div>
            )}

            {/* Success Message */}

            {successMsg && (
              <div className="mb-4 text-xs bg-green-500/10 border border-green-500/40 text-green-300 rounded-lg px-3 py-2 text-center flex items-center justify-center gap-2">
                <CheckCircle2 size={14} />
                {successMsg}
              </div>
            )}

            {/* STEP CONTAINER */}

            <div className="relative min-h-[280px]">

              <AnimatePresence custom={direction} mode="wait">

                <motion.div
                  key={step}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: 0.3,
                    ease: 'easeInOut',
                  }}
                  className="w-full flex flex-col gap-4"
                >

                  {/* ================= STEP 1 ================= */}

                  {step === 1 && (
                    <>

                      <input
                        name="firstName"
                        placeholder="First Name"
                        value={formData.firstName}
                        onChange={handleChange}
                        autoComplete="given-name"
                        required
                        minLength={3}
                        className={inputClass}
                      />

                      <input
                        name="lastName"
                        placeholder="Last Name"
                        value={formData.lastName}
                        onChange={handleChange}
                        autoComplete="family-name"
                        required
                        minLength={3}
                        className={inputClass}
                      />

                      <input
                        name="email"
                        type="email"
                        placeholder="Email Address"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        className={inputClass}
                      />

                      <input
                        name="mobile"
                        type="tel"
                        placeholder="Mobile Number"
                        value={formData.mobile}
                        onChange={handleChange}
                        autoComplete="tel"
                        className={inputClass}
                      />

                      {/* Password */}

                      <div className="relative">

                        <input
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Password (min 6 chars)"
                          value={formData.password}
                          onChange={handleChange}
                          autoComplete="new-password"
                          className={`${inputClass} pr-12`}
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword((v) => !v)
                          }
                          aria-label={
                            showPassword
                              ? 'Hide password'
                              : 'Show password'
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#00A3FF]"
                        >
                          {showPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>

                      </div>

                      {/* Terms */}

                      <label className="flex items-start gap-3 text-xs text-gray-300 cursor-pointer select-none mt-1">

                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) =>
                            setAcceptedTerms(e.target.checked)
                          }
                          className="mt-0.5 w-4 h-4 rounded border-white/20 bg-[#0A1C4F] accent-[#00A3FF] cursor-pointer"
                        />

                        <span className="leading-relaxed">

                          I agree to the{' '}

                          <button
                            type="button"
                            onClick={() => setShowTerms(true)}
                            className="text-[#00A3FF] font-semibold hover:underline"
                          >
                            Terms &amp; Conditions
                          </button>

                          {' '}and {' '}
                          <button
  type="button"
  onClick={() => setShowPrivacy(true)}
  className="text-[#00A3FF] font-semibold hover:underline"
>
  Privacy Policy
</button>

                        </span>

                      </label>

                    </>
                  )}

                  {/* ================= STEP 2 ================= */}

                  {step === 2 && (
                    <div className="space-y-4">

                      {/* Personal Information Heading */}

                      <div className="flex items-center gap-2">
                        <User
                          size={18}
                          className="text-[#00A3FF]"
                        />

                        <h3 className="text-sm font-semibold">
                          Personal Information
                        </h3>
                      </div>

                      {/* Gender */}

                      <div className="space-y-1.5">

                        <label className="text-xs font-medium text-gray-300">
                          Gender
                          <span className="text-red-400 ml-1">*</span>
                        </label>

                        <select
                          name="gender"
                          value={formData.gender}
                          onChange={handleChange}
                          className={`${inputClass} appearance-none`}
                        >
                          <option value="" className="bg-[#0A1C4F]">
                            Select Gender
                          </option>

                          <option value="Male" className="bg-[#0A1C4F]">
                            Male
                          </option>

                          <option value="Female" className="bg-[#0A1C4F]">
                            Female
                          </option>

                          <option value="Other" className="bg-[#0A1C4F]">
                            Other
                          </option>

                          <option value="Prefer not to say" className="bg-[#0A1C4F]">
                            Prefer not to say
                          </option>
                        </select>

                      </div>

                      {/* Date of Birth */}

                      <div className="space-y-1.5">

                        <label className="flex items-center gap-2 text-xs font-medium text-gray-300">
                          <CalendarDays
                            size={14}
                            className="text-[#00A3FF]"
                          />
                          Date of Birth
                          <span className="text-red-400">*</span>
                        </label>

                        <DobSelect
                          value={formData.dob}
                          onChange={(dob) =>
                            setFormData((current) => ({ ...current, dob }))
                          }
                          variant="dark"
                        />

                      </div>

                      {/* Address Heading */}

                      <div className="flex items-center gap-2 pt-3 border-t border-white/10">

                        <MapPin
                          size={18}
                          className="text-[#00A3FF]"
                        />

                        <div>
                          <h3 className="text-sm font-semibold">
                            Address Information
                          </h3>

                          <p className="text-[10px] text-gray-400">
                            Enter your current residential address.
                          </p>
                        </div>

                      </div>

                      {/* Country */}

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-gray-300">
                          Country <span className="text-red-400">*</span>
                        </label>

                        <input
                          name="country"
                          placeholder="e.g. Nepal"
                          value={formData.country}
                          onChange={handleChange}
                          className={inputClass}
                        />
                      </div>

                      {/* Province */}

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-gray-300">
                          Province / State <span className="text-red-400">*</span>
                        </label>

                        <input
                          name="province"
                          placeholder="e.g. Madhesh Province"
                          value={formData.province}
                          onChange={handleChange}
                          className={inputClass}
                        />
                      </div>

                      {/* District */}

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-gray-300">
                          District <span className="text-red-400">*</span>
                        </label>

                        <input
                          name="district"
                          placeholder="e.g. Saptari"
                          value={formData.district}
                          onChange={handleChange}
                          className={inputClass}
                        />
                      </div>

                      {/* Municipality */}

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-gray-300">
                          Municipality / Rural Municipality
                          <span className="text-red-400 ml-1">*</span>
                        </label>

                        <input
                          name="municipality"
                          placeholder="e.g. Tilathi-Koiladi Rural Municipality"
                          value={formData.municipality}
                          onChange={handleChange}
                          className={inputClass}
                        />
                      </div>

                      {/* Tole */}

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-gray-300">
                          Tole / Street / Local Area
                          <span className="text-red-400 ml-1">*</span>
                        </label>

                        <input
                          name="tole"
                          placeholder="e.g. Launiya"
                          value={formData.tole}
                          onChange={handleChange}
                          className={inputClass}
                        />
                      </div>

                      <p className="text-[10px] text-gray-500 leading-relaxed">
                        All personal and address fields are required.
                        Please provide accurate information.
                      </p>

                    </div>
                  )}

                  {/* ================= STEP 3 ================= */}

                  {step === 3 && (
                    <>

                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles
                          size={16}
                          className="text-[#00A3FF]"
                        />

                        <p className="text-xs text-[#00A3FF] font-semibold uppercase tracking-wider">
                          All fields are optional
                        </p>
                      </div>

                      <input
                        name="education"
                        placeholder="Education (e.g., B.Tech)"
                        value={formData.education}
                        onChange={handleChange}
                        className={inputClass}
                      />

                      <input
                        name="occupation"
                        placeholder="Occupation"
                        value={formData.occupation}
                        onChange={handleChange}
                        className={inputClass}
                      />

                      <input
                        name="skills"
                        placeholder="Skills (comma separated)"
                        value={formData.skills}
                        onChange={handleChange}
                        className={inputClass}
                      />

                      <input
                        name="company"
                        placeholder="Company Name"
                        value={formData.company}
                        onChange={handleChange}
                        className={inputClass}
                      />

                      <input
                        name="website"
                        placeholder="Portfolio / Website"
                        value={formData.website}
                        onChange={handleChange}
                        className={inputClass}
                      />

                    </>
                  )}

                  {/* ================= STEP 4 ================= */}

                  {step === 4 && (
                    <div className="flex flex-col items-center text-center space-y-4">

                      <div className="w-16 h-16 bg-[#00A3FF]/10 rounded-full flex items-center justify-center mb-2 shadow-[0_0_20px_rgba(0,163,255,0.2)]">
                        <Mail
                          size={32}
                          className="text-[#00A3FF]"
                        />
                      </div>

                      <h3 className="font-semibold text-lg">
                        Verify your Email
                      </h3>

                      <p className="text-xs text-gray-400">
                        We will send a 6-digit code to
                        <br />

                        <strong className="text-white">
                          {formData.email}
                        </strong>
                      </p>

                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={isSendingOtp}
                        className="text-xs font-semibold text-[#00A3FF] hover:text-white transition underline underline-offset-4 py-2 disabled:opacity-50"
                      >
                        {isSendingOtp
                          ? 'Sending...'
                          : 'Click to Send OTP Code'}
                      </button>

                      <input
                        name="otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="Enter 6-digit OTP"
                        value={formData.otp}
                        onChange={(e) => {
                          const value = e.target.value
                            .replace(/\D/g, '')
                            .slice(0, 6);

                          setFormData((prev) => ({
                            ...prev,
                            otp: value,
                          }));
                          setIsOtpVerified(false);
                        }}
                        className={`${inputClass} text-center tracking-[0.5em] font-bold text-lg`}
                      />

                      {isOtpVerified && (
                        <p className="flex items-center gap-1 text-xs font-bold text-green-400">
                          <CheckCircle2 size={14} /> Email verified
                        </p>
                      )}

                    </div>
                  )}

                  {/* ================= STEP 5 ================= */}

                  {step === 5 && (
                    <div className="flex flex-col items-center text-center space-y-4 pt-6">

                      <ShieldCheck
                        size={48}
                        className="text-green-400"
                      />

                      <h3 className="font-semibold text-xl">
                        Almost there!
                      </h3>

                      <p className="text-xs text-gray-400">
                        Do you have a referral code?
                      </p>

                      <input
                        name="referralCode"
                        placeholder="Referral Code (Optional)"
                        value={formData.referralCode}
                        onChange={handleChange}
                        className={`${inputClass} text-center uppercase tracking-wider`}
                      />

                      {/* Address Preview */}

                      <div className="w-full bg-[#0A1C4F]/70 border border-white/10 rounded-xl p-4 text-left">

                        <div className="flex items-center gap-2 mb-2">
                          <MapPin
                            size={15}
                            className="text-[#00A3FF]"
                          />

                          <p className="text-[10px] text-[#00A3FF] uppercase tracking-wider font-semibold">
                            Your Address
                          </p>
                        </div>

                        <p className="text-xs text-gray-300 leading-relaxed">
                          {getCompleteAddress()}
                        </p>

                      </div>

                    </div>
                  )}

                </motion.div>

              </AnimatePresence>

            </div>

            {/* ================= NAVIGATION BUTTONS ================= */}

            <div className="flex gap-4 mt-8 pt-4 border-t border-white/10">

              {step > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="w-1/3 py-3 rounded-xl border border-white/20 text-white font-semibold hover:bg-white/5 transition flex items-center justify-center gap-2"
                >
                  <ArrowLeft size={16} />
                  Back
                </button>
              )}

              {step < 5 ? (

                <button
                  type="button"
                  onClick={handleNextClick}
                  disabled={isVerifyingOtp}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-[#00A3FF] text-white font-bold shadow-lg hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isVerifyingOtp
                    ? 'Verifying...'
                    : step === 4 && !isOtpVerified
                      ? 'Verify & Continue'
                      : 'Next Step'}
                  <ArrowRight size={16} />
                </button>

              ) : (

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-400 text-white font-bold shadow-lg hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting
                    ? 'Creating...'
                    : 'Complete Signup'}

                  <CheckCircle2 size={16} />
                </button>

              )}

            </div>

            {/* LOGIN LINK */}

            <div className="text-center mt-6">
              <p className="text-xs text-gray-400">

                Already have an account?{' '}

                <Link
                  to="/login"
                  className="text-[#00A3FF] font-semibold hover:underline"
                >
                  Sign in
                </Link>

              </p>
            </div>

            {step === 1 && (
              <>
                <div className="my-5 flex items-center gap-2">
                  <hr className="flex-1 border-white/10" />
                  <span className="text-xs text-gray-400">or sign up with</span>
                  <hr className="flex-1 border-white/10" />
                </div>
                <GoogleLoginButton
                  text="signup_with"
                  onDeactivated={handleDeactivatedLogin}
                />
              </>
            )}

          </div>
        </div>

      </motion.div>

      {/* TERMS AND CONDITIONS MODAL */}

      <TermsAndConditions
        isOpen={showTerms}
        onClose={() => setShowTerms(false)}
        onAccept={() => setAcceptedTerms(true)}
      />

      {/* PRIVACY POLICY MODAL */}
<PrivacyPolicy
  isOpen={showPrivacy}
  onClose={() => setShowPrivacy(false)}
  onAccept={() => setAcceptedTerms(true)}
/>



    </div>
  );
}
