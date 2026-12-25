// server/controllers/authController.js
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const { randomBytes, randomInt } = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const { signAccessToken, signReactivationToken } = require('../utils/authTokens');
const User = require('../models/User');
const OTP = require('../models/OTP');
const { pushNotification } = require('../utils/notify');
const { getBlockSets, getHiddenUserIds } = require('../utils/blocks');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID?.trim());
const OTP_TTL_MS = 10 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^\+?\d{7,15}$/;
const NAME_COOLDOWN_DAYS = 7;
const USERNAME_COOLDOWN_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;
const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

exports.checkUsername = async (req, res) => {
  try {
    const username = String(req.query.u || '').trim().toLowerCase();
    if (!username) return res.json({ available: false, reason: 'empty' });
    if (!USERNAME_RE.test(username)) return res.json({ available: false, reason: 'format' });
    const exists = await User.exists({ username, _id: { $ne: req.userId } });
    return res.json({ available: !exists, reason: exists ? 'taken' : null });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.usernameSuggestions = async (req, res) => {
  try {
    const query = String(req.query.q || '').trim().toLowerCase().replace(/[^a-z0-9._]/g, '');
    if (query.length < 2) return res.json([]);
    const base = query.slice(0, 20);
    const candidates = new Set();
    const suffixes = ['', '1', '2', '3', '7', '9', '007', '123', '2026', '_', '.', '99', '88'];
    const prefixes = ['', 'the', 'real', 'its', 'hey', 'iam', 'mr', 'ms', 'dr'];
    for (const prefix of prefixes) {
      for (const suffix of suffixes) {
        const candidate = `${prefix}${base}${suffix}`.slice(0, 30);
        if (USERNAME_RE.test(candidate)) candidates.add(candidate);
      }
    }
    const pool = [...candidates];
    if (!pool.length) return res.json([]);
    const taken = await User.find({
      username: { $in: pool },
      _id: { $ne: req.userId },
    }).select('username').lean();
    const takenSet = new Set(taken.map((item) => item.username));
    return res.json(pool.filter((candidate) => !takenSet.has(candidate)).slice(0, 6));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

function daysUntil(date, days) {
  if (!date) return 0;
  const elapsed = Date.now() - new Date(date).getTime();
  const remaining = days * DAY_MS - elapsed;
  return remaining > 0 ? Math.ceil(remaining / DAY_MS) : 0;
}

function isProfileComplete(user) {
  return Boolean(
    user?.dob &&
    user?.username &&
    user?.mobile &&
    !String(user.mobile).startsWith('g_') &&
    user?.country &&
    user?.province &&
    user?.district &&
    user?.municipality &&
    user?.tole
  );
}

function computeMissingFields(user) {
  const missing = [];
  if (!user?.dob) missing.push('dob');
  if (!user?.username) missing.push('username');
  if (!user?.mobile || String(user.mobile).startsWith('g_')) missing.push('mobile');
  if (!user?.country) missing.push('country');
  if (!user?.province) missing.push('province');
  if (!user?.district) missing.push('district');
  if (!user?.municipality) missing.push('municipality');
  if (!user?.tole) missing.push('tole');
  return missing;
}

// ---------- helpers ----------
async function generateReferralCode() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const suffix = randomInt(0x1000000).toString(16).padStart(6, '0').toUpperCase();
    const code = `NEX-${suffix}`;
    const exists = await User.exists({ referralCode: code });
    if (!exists) return code;
  }
  throw new Error('Could not generate a unique referral code. Try again.');
}

function signToken(id) {
  return signAccessToken(id);
}

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

async function deactivatedLoginResponse(user, res) {
  const now = new Date();
  const scheduledFor = user.deletionScheduledFor || null;
  if (scheduledFor && scheduledFor <= now) {
    const result = await User.deleteOne({ _id: user._id, deletionScheduledFor: { $lte: now } });
    if (result.deletedCount === 0 && await User.exists({ _id: user._id })) {
      return res.status(409).json({ error: 'Account status changed. Please sign in again.' });
    }
    return res.status(410).json({
      error: 'This account was permanently deleted because the 30-day grace period expired.',
    });
  }

  const deletionInfo = scheduledFor
    ? {
        scheduledFor,
        reason: user.deletionReason || null,
        daysLeft: Math.max(0, Math.ceil((scheduledFor.getTime() - now.getTime()) / DAY_MS)),
      }
    : null;

  return res.status(403).json({
    deactivated: true,
    deletionPending: Boolean(scheduledFor),
    deletionInfo,
    error: scheduledFor
      ? 'Your account is scheduled for deletion. Reactivate it before the deadline to cancel deletion.'
      : 'Your account is deactivated. Reactivate it to continue.',
    token: signReactivationToken(String(user._id)),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
}

// ---------- OTP ----------
exports.requestOTP = async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const mobile = typeof req.body?.mobile === 'string' ? req.body.mobile.trim() : '';

    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'A valid email is required' });
    }

    if (await User.exists({ email })) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    if (mobile) {
      if (!MOBILE_RE.test(mobile)) {
        return res.status(400).json({ error: 'Invalid mobile number' });
      }
      if (await User.exists({ mobile })) {
        return res.status(409).json({ error: 'Mobile number already registered' });
      }
    }

    const otp = randomInt(100000, 1000000).toString();
    await OTP.deleteMany({ email });
    await OTP.create({ email, otp });

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`[TEST MODE] OTP for ${email}: ${otp}`);
      return res.status(200).json({ success: true, message: 'OTP logged to console (no email creds)' });
    }

    // ... (email HTML unchanged; keep as-is)

    await transporter.sendMail({
      from: `"Nexora" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Your Nexora Verification Code',
      html: buildOtpEmail(otp),
    });

    return res.status(200).json({ success: true, message: 'OTP sent successfully' });
  } catch (err) {
    console.error('Email error:', err.message);
    return res.status(500).json({ error: 'Failed to send OTP' });
  }
};

exports.requestDeletionOTP = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('email isDeactivated');
    if (!user || user.isDeactivated) {
      return res.status(404).json({ error: 'Active account not found' });
    }

    const otp = randomInt(100000, 1000000).toString();
    await OTP.deleteMany({ email: user.email });
    await OTP.create({ email: user.email, otp });

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`[TEST MODE] Account deletion OTP for ${user.email}: ${otp}`);
      return res.status(200).json({ success: true, message: 'Verification code generated' });
    }

    await transporter.sendMail({
      from: `"Nexora" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: 'Your Nexora account deletion verification code',
      html: buildOtpEmail(otp),
    });
    return res.status(200).json({ success: true, message: 'Verification code sent' });
  } catch (err) {
    console.error('Account deletion OTP request failed:', err);
    return res.status(500).json({ error: 'Could not send verification code' });
  }
};

function buildOtpEmail(otp) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#172033">
      <h2 style="margin:0 0 16px;color:#063b8c">Nexora verification code</h2>
      <p style="font-size:15px;line-height:1.5">Use this code to verify your email address:</p>
      <p style="font-size:30px;font-weight:700;letter-spacing:8px;margin:24px 0">${otp}</p>
      <p style="font-size:13px;color:#5b6472">This code expires in 10 minutes. If you did not request it, you can ignore this message.</p>
    </div>
  `;
}

exports.verifyOTP = async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'Email and a valid 6-digit OTP are required' });
    }

    const valid = await OTP.findOne({
      email,
      otp,
      createdAt: { $gt: new Date(Date.now() - OTP_TTL_MS) },
    });
    if (!valid) return res.status(400).json({ error: 'Invalid or expired OTP' });

    return res.status(200).json({ success: true, message: 'OTP verified successfully' });
  } catch (err) {
    console.error('OTP verification error:', err.message);
    return res.status(500).json({ error: 'Server error during OTP verification' });
  }
};

// ---------- SIGNUP ----------
exports.signup = async (req, res) => {
  try {
    const body = req.body || {};
    const firstName = String(body.firstName || '').trim();
    const lastName = String(body.lastName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const mobile = String(body.mobile || '').trim();
    const otp = String(body.otp || '').trim();

    const invalidNames = [];
    if (firstName.length < 3) invalidNames.push('first name');
    if (lastName.length < 3) invalidNames.push('last name');
    if (invalidNames.length) {
      return res.status(400).json({
        error: `Please enter a valid ${invalidNames.join(' and ')}.`,
      });
    }

    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Invalid email' });
    if (typeof body.password !== 'string' || body.password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    if (!MOBILE_RE.test(mobile)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }
    for (const field of ['country', 'province', 'district', 'municipality', 'tole']) {
      if (!String(body[field] || '').trim()) {
        const label = field.charAt(0).toUpperCase() + field.slice(1);
        return res.status(400).json({ error: `${label} is required` });
      }
    }

    if (await User.exists({ email })) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    if (await User.exists({ mobile })) {
      return res.status(409).json({ error: 'Mobile number already registered' });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }
    const validOTP = await OTP.findOne({
      email,
      otp,
      createdAt: { $gt: new Date(Date.now() - OTP_TTL_MS) },
    });
    if (!validOTP) {
      return res.status(400).json({ error: 'Email not verified. Please verify a valid OTP.' });
    }

    const hashed = await bcrypt.hash(body.password, 10);
    const newUserReferralCode = await generateReferralCode();

    const user = await User.create({
      name: `${firstName} ${lastName}`.trim(),
      email,
      password: hashed,
      mobile,
      gender: body.gender || undefined,
      dob: body.dob || undefined,
      address: body.address || undefined,
      country: body.country || undefined,
      province: body.province || undefined,
      district: body.district || undefined,
      municipality: body.municipality || undefined,
      tole: body.tole || undefined,
      education: body.education || undefined,
      occupation: body.occupation || undefined,
      skills: Array.isArray(body.skills) ? body.skills : [],
      company: body.company || undefined,
      website: body.website || undefined,
      referralCode: newUserReferralCode,
      isVerified: true,
      coins: 0,
      needsProfileCompletion: Boolean(user.needsProfileCompletion),
      mandatorySinceStart: true,
    });

    const signupMissingFields = computeMissingFields(user);
    user.profileMissingFields = signupMissingFields;
    user.needsProfileCompletion = signupMissingFields.length > 0;
    await user.save();

    await OTP.deleteMany({ email });

    const submittedReferralCode = String(body.referralCode || '').trim().toUpperCase();
    if (submittedReferralCode) {
      const referrer = await User.findOneAndUpdate(
        { referralCode: submittedReferralCode },
        { $inc: { coins: 5 } },
        { new: true }
      ).select('_id');
      if (referrer) {
        await pushNotification(referrer._id, {
          type: 'suggestion',
          sender: user._id,
          message: `You earned 5 coins for referring ${user.name}!`,
        }, 'suggestions');
      }
    }

    return res.status(201).json({
      token: signToken(String(user._id)),
      user: {
        id: user._id,
        name: user.name,
        username: user.username || '',
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
        country: user.country,
        province: user.province,
        district: user.district,
        municipality: user.municipality,
        tole: user.tole,
        needsProfileCompletion: true,
        mandatorySinceStart: Boolean(user.mandatorySinceStart),
        profileMissingFields: computeMissingFields(user),
        nameChangedAt: user.nameChangedAt,
        usernameChangedAt: user.usernameChangedAt,
        education: user.education,
        occupation: user.occupation,
        skills: user.skills,
        company: user.company,
        website: user.website,
        profileImageUrl: user.profileImageUrl,
        bannerUrl: user.bannerUrl,
        referralCode: user.referralCode,
        coins: user.coins,
        plan: user.plan || 'free',
        planExpiresAt: user.planExpiresAt || null,
        planStartedAt: user.planStartedAt || null,
        createdAt: user.createdAt,
        followers: user.followers || [],
        following: user.following || [],
        settings: user.settings,
      },
    });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: err.message || 'Server error during signup' });
  }
};

// ---------- LOGIN ----------
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (user.isBlocked) {
      return res.status(403).json({ error: 'This account is currently unavailable' });
    }
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    if (user.isDeactivated || user.deletionScheduledFor) {
      return deactivatedLoginResponse(user, res);
    }
    const profileMissingFields = computeMissingFields(user);
    const needsProfileCompletion = profileMissingFields.length > 0;
    if (
      String(user.profileMissingFields?.join(',')) !== String(profileMissingFields.join(',')) ||
      user.needsProfileCompletion !== needsProfileCompletion
    ) {
      user.profileMissingFields = profileMissingFields;
      user.needsProfileCompletion = needsProfileCompletion;
      await user.save();
    }

    return res.status(200).json({
      token: signToken(String(user._id)),
      user: {
        id: user._id,
        name: user.name,
        username: user.username || '',
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
        country: user.country,
        province: user.province,
        district: user.district,
        municipality: user.municipality,
        tole: user.tole,
        needsProfileCompletion,
        isDeactivated: Boolean(user.isDeactivated),
        deletionScheduledFor: user.deletionScheduledFor || null,
        mandatorySinceStart: Boolean(user.mandatorySinceStart),
        profileMissingFields,
        nameChangedAt: user.nameChangedAt,
        usernameChangedAt: user.usernameChangedAt,
        education: user.education,
        occupation: user.occupation,
        skills: user.skills,
        company: user.company,
        website: user.website,
        profileImageUrl: user.profileImageUrl,
        bannerUrl: user.bannerUrl,
        linkedinUrl: user.linkedinUrl,
        githubUrl: user.githubUrl,
        bio: user.bio,
        hometown: user.hometown,
        educations: user.educations || [],
        experiences: user.experiences || [],
        hobbies: user.hobbies || [],
        socialLinks: user.socialLinks || [],
        ratingSummary: user.ratingSummary || { average: 0, count: 0 },
        referralCode: user.referralCode,
        coins: user.coins,
        plan: user.plan || 'free',
        planExpiresAt: user.planExpiresAt || null,
        planStartedAt: user.planStartedAt || null,
        createdAt: user.createdAt,
        followers: user.followers || [],
        following: user.following || [],
        settings: user.settings,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error during login' });
  }
};

// ---------- GOOGLE LOGIN ----------
exports.googleLogin = async (req, res) => {
  const credential = req.body?.credential;
  if (typeof credential !== 'string' || !credential.trim()) {
    return res.status(400).json({ error: 'Google credential is required' });
  }
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return res.status(500).json({ error: 'Google sign-in is not configured' });
  }

  try {
    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential.trim(),
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch (verificationError) {
      console.error('[GoogleAuth] ID token verification failed:', {
        name: verificationError.name,
        message: verificationError.message,
        code: verificationError.code,
      });
      return res.status(401).json({ error: 'Invalid Google credential' });
    }

    if (
      !payload ||
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      payload.email_verified !== true
    ) {
      return res.status(401).json({ error: 'A verified Google email is required' });
    }

    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();
    let user = await User.findOne({ googleId });
    if (!user) user = await User.findOne({ email });

    if (user) {
      if (user.isBlocked) {
        return res.status(403).json({ error: 'This account is currently unavailable' });
      }
      if (user.googleId && user.googleId !== googleId) {
        return res.status(409).json({ error: 'This email is linked to another Google account' });
      }
      if (user.isDeactivated || user.deletionScheduledFor) {
        return deactivatedLoginResponse(user, res);
      }

      let changed = false;
      if (!user.googleId) {
        user.googleId = googleId;
        changed = true;
      }
      if (typeof user.mobile !== 'string' || !user.mobile.trim()) {
        user.mobile = `g_${googleId}_${Date.now()}`;
        changed = true;
      }
      if (!user.profileImageUrl && payload.picture) {
        user.profileImageUrl = payload.picture;
        changed = true;
      }

      const profileMissingFields = computeMissingFields(user);
      const needsProfileCompletion = profileMissingFields.length > 0;
      if (
        user.needsProfileCompletion !== needsProfileCompletion ||
        String(user.profileMissingFields?.join(',')) !== String(profileMissingFields.join(','))
      ) {
        user.profileMissingFields = profileMissingFields;
        user.needsProfileCompletion = needsProfileCompletion;
        changed = true;
      }
      if (changed) await user.save();
    } else {
      const placeholderMobile = `g_${googleId}_${Date.now()}`;
      user = await User.create({
        name: payload.name || email.split('@')[0],
        email,
        password: await bcrypt.hash(randomBytes(32).toString('hex'), 10),
        mobile: placeholderMobile,
        profileImageUrl: payload.picture || '',
        isVerified: true,
        googleId,
        needsProfileCompletion: true,
        mandatorySinceStart: true,
        referralCode: await generateReferralCode(),
      });
      const profileMissingFields = computeMissingFields(user);
      user.profileMissingFields = profileMissingFields;
      user.needsProfileCompletion = profileMissingFields.length > 0;
      await user.save();
    }

    const profileMissingFields = computeMissingFields(user);
    const needsProfileCompletion = profileMissingFields.length > 0;

    return res.status(200).json({
      token: signToken(String(user._id)),
      needsProfileCompletion,
      mandatorySinceStart: Boolean(user.mandatorySinceStart),
      profileMissingFields,
      user: {
        id: user._id,
        name: user.name,
        username: user.username || '',
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
        country: user.country,
        province: user.province,
        district: user.district,
        municipality: user.municipality,
        tole: user.tole,
        needsProfileCompletion,
        isDeactivated: Boolean(user.isDeactivated),
        deletionScheduledFor: user.deletionScheduledFor || null,
        nameChangedAt: user.nameChangedAt,
        usernameChangedAt: user.usernameChangedAt,
        education: user.education,
        occupation: user.occupation,
        skills: user.skills,
        company: user.company,
        website: user.website,
        profileImageUrl: user.profileImageUrl,
        bannerUrl: user.bannerUrl,
        linkedinUrl: user.linkedinUrl,
        githubUrl: user.githubUrl,
        bio: user.bio,
        hometown: user.hometown,
        educations: user.educations || [],
        experiences: user.experiences || [],
        hobbies: user.hobbies || [],
        socialLinks: user.socialLinks || [],
        ratingSummary: user.ratingSummary || { average: 0, count: 0 },
        referralCode: user.referralCode,
        coins: user.coins,
        plan: user.plan || 'free',
        planExpiresAt: user.planExpiresAt || null,
        planStartedAt: user.planStartedAt || null,
        followers: user.followers || [],
        following: user.following || [],
        settings: user.settings,
      },
    });
  } catch (err) {
    console.error('[GoogleAuth] Account sign-in failed:', {
      name: err.name,
      code: err.code,
      validationPaths: err.errors ? Object.keys(err.errors) : undefined,
    });
    if (err.code === 11000) {
      return res.status(409).json({ error: 'An account already exists for this Google email' });
    }
    return res.status(500).json({ error: 'Google sign-in failed' });
  }
};

// ---------- ME ----------
exports.me = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password -notifications');
    if (!user) return res.status(401).json({ error: 'User not found' });
    const profileMissingFields = computeMissingFields(user);
    const needsProfileCompletion = profileMissingFields.length > 0;
    if (
      user.needsProfileCompletion !== needsProfileCompletion ||
      String(user.profileMissingFields?.join(',')) !== String(profileMissingFields.join(','))
    ) {
      user.profileMissingFields = profileMissingFields;
      user.needsProfileCompletion = needsProfileCompletion;
      await user.save();
    }
    return res.status(200).json({
      token: signAccessToken(String(user._id)),
      user: {
        id: user._id,
        name: user.name,
        username: user.username || '',
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
        country: user.country,
        province: user.province,
        district: user.district,
        municipality: user.municipality,
        tole: user.tole,
        needsProfileCompletion,
        isDeactivated: Boolean(user.isDeactivated),
        deletionScheduledFor: user.deletionScheduledFor || null,
        mandatorySinceStart: Boolean(user.mandatorySinceStart),
        profileMissingFields,
        nameChangedAt: user.nameChangedAt,
        usernameChangedAt: user.usernameChangedAt,
        hometown: user.hometown,
        education: user.education,
        educations: user.educations || [],
        experiences: user.experiences || [],
        hobbies: user.hobbies || [],
        socialLinks: user.socialLinks || [],
        occupation: user.occupation,
        skills: user.skills,
        company: user.company,
        website: user.website,
        profileImageUrl: user.profileImageUrl,
        bannerUrl: user.bannerUrl,
        linkedinUrl: user.linkedinUrl,
        githubUrl: user.githubUrl,
        bio: user.bio,
        ratingSummary: user.ratingSummary || { average: 0, count: 0 },
        referralCode: user.referralCode,
        coins: user.coins,
        plan: user.plan || 'free',
        planExpiresAt: user.planExpiresAt || null,
        planStartedAt: user.planStartedAt || null,
        createdAt: user.createdAt,
        followers: user.followers || [],
        following: user.following || [],
        settings: user.settings,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server error' });
  }
};

// ---------- SEARCH ----------
exports.searchUsers = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.status(200).json({ users: [] });
    const blockSets = await getBlockSets(req.userId);
    const excludedIds = [...getHiddenUserIds(blockSets), String(req.userId)];
    const users = await User.find({
      _id: { $nin: excludedIds },
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
      name: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' },
    })
      .select('name occupation profileImageUrl company')
      .limit(10);
    return res.status(200).json({ users });
  } catch (err) {
    return res.status(500).json({ error: 'Search failed' });
  }
};

// ---------- UPDATE PROFILE (whitelisted) ----------
const ALLOWED_PROFILE_FIELDS = [
  'name', 'username', 'mobile', 'address',
  'country', 'province', 'district', 'municipality', 'tole',
  'education', 'occupation',
  'skills', 'company', 'website', 'profileImageUrl', 'bannerUrl',
  'linkedinUrl', 'githubUrl', 'bio', 'gender', 'dob',
  'hometown', 'educations', 'experiences', 'hobbies', 'socialLinks',
];

const MAX_SOCIAL_LINKS = 15;
const MAX_HOBBIES = 20;
const MAX_EDUCATIONS = 10;
const MAX_EXPERIENCES = 15;

exports.updateAccount = async (req, res) => {
  try {
    const body = req.body || {};
    const updates = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) return res.status(400).json({ error: 'Name is too short' });
      if (name.length > 80) return res.status(400).json({ error: 'Name is too long' });
      const current = await User.findById(req.userId).select('name nameChangedAt');
      if (!current) return res.status(404).json({ error: 'User not found' });
      if (name !== current.name) {
        const wait = daysUntil(current.nameChangedAt, NAME_COOLDOWN_DAYS);
        if (wait > 0) {
          return res.status(429).json({
            error: `You can change your name again in ${wait} day${wait === 1 ? '' : 's'}`
          });
        }
        updates.name = name;
        updates.nameChangedAt = new Date();
      }
    }

    if (body.username !== undefined) {
      const username = String(body.username).trim().toLowerCase();
      if (!USERNAME_RE.test(username)) {
        return res.status(400).json({
          error: 'Username must be 3–30 characters, letters, numbers, dots, or underscores only'
        });
      }
      const current = await User.findById(req.userId).select('username usernameChangedAt');
      if (!current) return res.status(404).json({ error: 'User not found' });
      if (username !== current.username) {
        const wait = daysUntil(current.usernameChangedAt, USERNAME_COOLDOWN_DAYS);
        if (wait > 0) {
          return res.status(429).json({
            error: `You can change your username again in ${wait} day${wait === 1 ? '' : 's'}`
          });
        }
        const clash = await User.findOne({ username, _id: { $ne: req.userId } });
        if (clash) return res.status(409).json({ error: 'Username already taken' });
        updates.username = username;
        updates.usernameChangedAt = new Date();
      }
    }

    if (body.email !== undefined) {
      const email = String(body.email).trim().toLowerCase();
      if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Invalid email' });
      const current = await User.findById(req.userId).select('email');
      if (!current) return res.status(404).json({ error: 'User not found' });
      if (email !== current.email) {
        const clash = await User.findOne({ email, _id: { $ne: req.userId } });
        if (clash) return res.status(409).json({ error: 'Email already in use' });
        updates.email = email;
      }
    }

    if (body.mobile !== undefined) {
      const mobile = String(body.mobile).trim();
      if (!MOBILE_RE.test(mobile)) return res.status(400).json({ error: 'Invalid mobile number' });
      const current = await User.findById(req.userId).select('mobile');
      if (!current) return res.status(404).json({ error: 'User not found' });
      if (mobile !== current.mobile) {
        const clash = await User.findOne({ mobile, _id: { $ne: req.userId } });
        if (clash) return res.status(409).json({ error: 'Mobile number already in use' });
        updates.mobile = mobile;
      }
    }

    const addressFields = ['country', 'province', 'district', 'municipality', 'tole'];
    if (addressFields.some((field) => body[field] !== undefined)) {
      for (const field of addressFields) {
        const value = String(body[field] ?? '').trim();
        if (!value) {
          const label = field.charAt(0).toUpperCase() + field.slice(1);
          return res.status(400).json({ error: `${label} is required` });
        }
        updates[field] = value.slice(0, 120);
      }
    }
    if (body.address !== undefined) {
      updates.address = String(body.address).trim().slice(0, 300);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No changes to save' });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password -notifications');
    if (!updatedUser) return res.status(404).json({ error: 'User not found' });

    const finalMissing = computeMissingFields(updatedUser);
    await User.updateOne(
      { _id: req.userId },
      { $set: { profileMissingFields: finalMissing, needsProfileCompletion: finalMissing.length > 0 } }
    );
    updatedUser.profileMissingFields = finalMissing;
    updatedUser.needsProfileCompletion = finalMissing.length > 0;

    return res.json({ success: true, user: updatedUser });
  } catch (err) {
    console.error('updateAccount error:', err);
    return res.status(500).json({ error: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const updates = {};
    for (const key of ALLOWED_PROFILE_FIELDS) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const addressFields = ['country', 'province', 'district', 'municipality', 'tole'];
    const touchingAddress = addressFields.some((field) => req.body[field] !== undefined);
    if (touchingAddress) {
      for (const field of addressFields) {
        const value = String(req.body[field] ?? '').trim();
        if (!value) {
          const label = field.charAt(0).toUpperCase() + field.slice(1);
          return res.status(400).json({ error: `${label} is required` });
        }
        updates[field] = value.slice(0, 120);
      }
    }

    if (updates.mobile) {
      if (!/^\+?\d{7,15}$/.test(updates.mobile)) {
        return res.status(400).json({ error: 'Invalid mobile number' });
      }
      const clash = await User.findOne({ mobile: updates.mobile, _id: { $ne: req.userId } });
      if (clash) return res.status(409).json({ error: 'Mobile already in use' });
    }
    if (updates.skills && !Array.isArray(updates.skills)) {
      return res.status(400).json({ error: 'skills must be an array' });
    }
    if (updates.bio && String(updates.bio).length > 200) {
      return res.status(400).json({ error: 'Bio must be 200 characters or fewer' });
    }
    if (updates.hometown && String(updates.hometown).length > 100) {
      return res.status(400).json({ error: 'Hometown must be 100 characters or fewer' });
    }
    if (updates.socialLinks !== undefined) {
      if (!Array.isArray(updates.socialLinks)) {
        return res.status(400).json({ error: 'socialLinks must be an array' });
      }
      const cleaned = updates.socialLinks
        .filter((link) => link && (link.platform || link.url))
        .map((link) => ({
          platform: String(link.platform || '').trim().slice(0, 40),
          url: String(link.url || '').trim().slice(0, 300),
        }))
        .filter((link) => link.platform || link.url)
        .slice(0, MAX_SOCIAL_LINKS);
      updates.socialLinks = cleaned.map((link) => ({
        ...link,
        url: link.url && !/^https?:\/\//i.test(link.url) ? `https://${link.url}` : link.url,
      }));
    }
    if (updates.hobbies !== undefined) {
      if (!Array.isArray(updates.hobbies)) {
        return res.status(400).json({ error: 'hobbies must be an array' });
      }
      updates.hobbies = updates.hobbies
        .map((hobby) => String(hobby || '').trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, MAX_HOBBIES);
    }
    if (updates.educations !== undefined) {
      if (!Array.isArray(updates.educations)) {
        return res.status(400).json({ error: 'educations must be an array' });
      }
      const allowedLevels = ['School', 'High School', 'Undergraduate', 'Graduate', 'Post Graduate', 'Doctoral', 'Other'];
      updates.educations = updates.educations
        .filter((item) => item && (item.institution || item.level || item.field))
        .slice(0, MAX_EDUCATIONS)
        .map((item) => ({
          level: allowedLevels.includes(item.level) ? item.level : 'Other',
          institution: String(item.institution || '').trim().slice(0, 150),
          field: String(item.field || '').trim().slice(0, 120),
          startYear: String(item.startYear || '').trim().slice(0, 10),
          endYear: String(item.endYear || '').trim().slice(0, 10),
          currentlyStudying: Boolean(item.currentlyStudying),
        }));
    }
    if (updates.experiences !== undefined) {
      if (!Array.isArray(updates.experiences)) {
        return res.status(400).json({ error: 'experiences must be an array' });
      }
      updates.experiences = updates.experiences
        .filter((item) => item && (item.title || item.company))
        .slice(0, MAX_EXPERIENCES)
        .map((item) => ({
          title: String(item.title || '').trim().slice(0, 120),
          company: String(item.company || '').trim().slice(0, 120),
          location: String(item.location || '').trim().slice(0, 100),
          startDate: String(item.startDate || '').trim().slice(0, 20),
          endDate: String(item.endDate || '').trim().slice(0, 20),
          current: Boolean(item.current),
          description: String(item.description || '').trim().slice(0, 500),
        }));
    }

    const currentUser = await User.findById(req.userId).select(
      'name username nameChangedAt usernameChangedAt dob mobile address country province district municipality tole needsProfileCompletion'
    );
    if (!currentUser) return res.status(404).json({ error: 'User not found' });

    if (req.body.name !== undefined) {
      const newName = String(req.body.name).trim();
      if (newName.length < 2) return res.status(400).json({ error: 'Name is too short' });
      if (newName.length > 80) return res.status(400).json({ error: 'Name is too long' });
      if (newName !== currentUser.name) {
        const wait = daysUntil(currentUser.nameChangedAt, NAME_COOLDOWN_DAYS);
        if (wait > 0) {
          return res.status(429).json({
            error: `You can change your name again in ${wait} day${wait === 1 ? '' : 's'}`,
          });
        }
        updates.name = newName;
        updates.nameChangedAt = new Date();
      } else {
        delete updates.name;
      }
    }

    if (req.body.username !== undefined) {
      const newUsername = String(req.body.username).trim().toLowerCase();
      if (!USERNAME_RE.test(newUsername)) {
        return res.status(400).json({
          error: 'Username must be 3–30 characters, letters, numbers, dots, or underscores only',
        });
      }
      if (newUsername !== currentUser.username) {
        const wait = daysUntil(currentUser.usernameChangedAt, USERNAME_COOLDOWN_DAYS);
        if (wait > 0) {
          return res.status(429).json({
            error: `You can change your username again in ${wait} day${wait === 1 ? '' : 's'}`,
          });
        }
        const clash = await User.findOne({ username: newUsername, _id: { $ne: req.userId } });
        if (clash) return res.status(409).json({ error: 'Username already taken' });
        updates.username = newUsername;
        updates.usernameChangedAt = new Date();
      } else {
        delete updates.username;
      }
    }

    const final = {
      ...currentUser.toObject(),
      ...updates,
    };
    const finalMissing = computeMissingFields(final);
    updates.profileMissingFields = finalMissing;
    updates.needsProfileCompletion = finalMissing.length > 0;

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password -notifications');

    if (!updatedUser) return res.status(404).json({ error: 'User not found' });
    return res.status(200).json({ success: true, user: updatedUser });
  } catch (err) {
    console.error('Profile Update Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// NOTE: getUserProfile in authController is DELETED — use socialController.getUserProfile.
// Removes the unauthenticated /api/auth/user/:id route that leaked user data.

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      !currentPassword ||
      newPassword.length < 6 ||
      newPassword.length > 128
    ) {
      return res.status(400).json({ error: 'Current password and a new password (6–128 characters) are required' });
    }

    const user = await User.findById(req.userId).select('+password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'Choose a different new password' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
