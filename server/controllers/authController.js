// server/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { randomBytes, randomInt } = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const OTP = require('../models/OTP');
const { pushNotification } = require('../utils/notify');
const { getBlockSets, getHiddenUserIds } = require('../utils/blocks');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID?.trim());
const OTP_TTL_MS = 10 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^\+?\d{7,15}$/;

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
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET not configured');
  }
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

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

function buildOtpEmail(otp) {
  // Paste your existing email HTML template here, using `${otp}` and `process.env.FRONTEND_URL`
  return `<div>...your existing template with ${otp}...</div>`;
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
      education: body.education || undefined,
      occupation: body.occupation || undefined,
      skills: Array.isArray(body.skills) ? body.skills : [],
      company: body.company || undefined,
      website: body.website || undefined,
      referralCode: newUserReferralCode,
      isVerified: true,
      coins: 0,
    });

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
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
        education: user.education,
        occupation: user.occupation,
        skills: user.skills,
        company: user.company,
        website: user.website,
        profileImageUrl: user.profileImageUrl,
        bannerUrl: user.bannerUrl,
        referralCode: user.referralCode,
        coins: user.coins,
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
    if (user.isBlocked || user.isDeactivated) {
      return res.status(403).json({ error: 'This account is currently unavailable' });
    }
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    return res.status(200).json({
      token: signToken(String(user._id)),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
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
      if (user.isBlocked || user.isDeactivated) {
        return res.status(403).json({ error: 'This account is currently unavailable' });
      }
      if (user.googleId && user.googleId !== googleId) {
        return res.status(409).json({ error: 'This email is linked to another Google account' });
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

      const needsProfileCompletion =
        !user.dob || !user.address || !user.mobile || user.mobile.startsWith('g_');
      if (user.needsProfileCompletion !== needsProfileCompletion) {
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
        referralCode: await generateReferralCode(),
      });
    }

    const needsProfileCompletion =
      !user.dob || !user.address || !user.mobile || user.mobile.startsWith('g_');

    return res.status(200).json({
      token: signToken(String(user._id)),
      needsProfileCompletion,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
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
    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        dob: user.dob,
        address: user.address,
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
  'name', 'mobile', 'address', 'education', 'occupation',
  'skills', 'company', 'website', 'profileImageUrl', 'bannerUrl',
  'linkedinUrl', 'githubUrl', 'bio', 'gender', 'dob',
  'hometown', 'educations', 'experiences', 'hobbies', 'socialLinks',
];

const MAX_SOCIAL_LINKS = 15;
const MAX_HOBBIES = 20;
const MAX_EDUCATIONS = 10;
const MAX_EXPERIENCES = 15;

exports.updateProfile = async (req, res) => {
  try {
    const updates = {};
    for (const key of ALLOWED_PROFILE_FIELDS) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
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
    if (updates.dob && updates.address && updates.mobile && !updates.mobile.startsWith('g_')) {
      updates.needsProfileCompletion = false;
    }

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

exports.deactivateAccount = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { isDeactivated: true, deactivatedAt: new Date() } },
      { new: true }
    ).select('_id');
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.deleteAccount = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.userId).select('_id');
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};