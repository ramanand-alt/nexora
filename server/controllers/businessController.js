// server/controllers/businessController.js
const Job = require('../models/Job');
const Application = require('../models/Application');
const User = require('../models/User');
const {
  getUserBusinessAccess,
  hasPermission,
  businessForAccess,
} = require('../utils/businessAccess');

exports.getBusinessDashboard = async (req, res) => {
  try {
    const access = await getUserBusinessAccess(req.userId, req.query.businessId);
    if (!access) return res.status(404).json({ error: 'Business not found' });
    const { business, role, permissions } = access;
    const canManageJobs = hasPermission(permissions, 'jobs');
    const canManageInternships = hasPermission(permissions, 'internships');
    const canViewApplicants = hasPermission(permissions, 'applicants');
    const jobTypes = [
      ...(canManageJobs ? ['Job'] : []),
      ...(canManageInternships ? ['Internship'] : []),
    ];

    const [jobs, applications] = await Promise.all([
      jobTypes.length
        ? Job.find({ business: business._id, type: { $in: jobTypes } }).sort({ createdAt: -1 })
        : [],
      canViewApplicants
        ? Application.find({ business: business._id })
        .populate('job', 'title type')
        .populate('applicant', 'name email occupation skills')
        .sort({ createdAt: -1 })
        : [],
    ]);

    return res.json({
      business: businessForAccess(access),
      jobs,
      applications,
      role,
      permissions,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const ALLOWED_JOB_FIELDS = [
  'title', 'type', 'category', 'workType', 'location', 'description',
  'postImageUrl', 'applicationDeadline', 'salary', 'experience', 'eligibility',
  'stipend', 'duration', 'requirements', 'responsibilities',
  'recruitmentProcess',
];

exports.createJob = async (req, res) => {
  try {
    const access = await getUserBusinessAccess(req.userId, req.body.businessId);
    let business = access?.business;
    if (!access) {
      const user = await User.findById(req.userId).select('plan planExpiresAt');
      const expired =
        user?.planExpiresAt && new Date(user.planExpiresAt) <= new Date();
      if (!user || expired || user.plan !== 'premium') {
        return res.status(403).json({
          error: 'You must be a verified business or a Nexora Premium member to post jobs',
        });
      }
    }
    if (!['Job', 'Internship'].includes(req.body.type)) {
      return res.status(400).json({ error: 'Invalid posting type' });
    }
    const scope = req.body.type === 'Internship' ? 'internships' : 'jobs';
    if (access && !hasPermission(access.permissions, scope)) {
      return res.status(403).json({ error: `You do not have permission to manage ${scope}` });
    }
    const payload = {};
    for (const k of ALLOWED_JOB_FIELDS) {
      if (req.body[k] !== undefined) payload[k] = req.body[k];
    }
    if (!payload.title || !payload.type || !payload.workType || !payload.location || !payload.description) {
      return res.status(400).json({ error: 'Missing required job fields' });
    }

    const job = await Job.create({
      ...payload,
      business: business?._id || null,
      postedBy: req.userId,
      posterType: business ? 'business' : 'user',
    });
    return res.status(201).json(job);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).select('type business postedBy');
    if (!job) return res.status(404).json({ error: 'Job not found' });

    let ownsJob = String(job.postedBy) === String(req.userId);
    if (!ownsJob) {
      const access = await getUserBusinessAccess(req.userId, req.body.businessId);
      ownsJob = !!(
        access &&
        job.business &&
        String(job.business) === String(access.business._id) &&
        hasPermission(
          access.permissions,
          job.type === 'Internship' ? 'internships' : 'jobs'
        )
      );
    }
    if (!ownsJob) return res.status(403).json({ error: 'You do not own this job' });

    await Job.findByIdAndDelete(job._id);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  try {
    const access = await getUserBusinessAccess(req.userId, req.body.businessId);
    if (!access) return res.status(403).json({ error: 'You do not have access to this business' });
    if (!hasPermission(access.permissions, 'applicants')) {
      return res.status(403).json({ error: 'You do not have permission to manage applicants' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ error: 'Application not found' });
    if (String(application.business) !== String(access.business._id)) {
      return res.status(403).json({ error: 'You do not own this application' });
    }

    const { status, interviewDetails } = req.body;
    const allowed = ['Pending', 'Reviewed', 'Shortlisted', 'Interviewing', 'Accepted', 'Rejected'];
    if (status !== undefined && !allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    if (status !== undefined) application.status = status;
    if (interviewDetails !== undefined) application.interviewDetails = interviewDetails;

    await application.save();
    return res.json(application);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};