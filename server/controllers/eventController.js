const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const EventScore = require('../models/EventScore');
const Business = require('../models/Business');
const User = require('../models/User');
const { includesId } = require('../utils/arrayHelpers');
const { pushNotification } = require('../utils/notify');
const { getUserBusinessAccess, hasPermission } = require('../utils/businessAccess');

const ALLOWED_FIELDS = [
  'eventType', 'title', 'description', 'bannerUrl', 'category', 'tags',
  'registrationStart', 'registrationDeadline', 'eventStart', 'eventEnd', 'timeZone',
  'mode', 'venueName', 'fullAddress', 'googleMapsLocation', 'meetingPlatform', 'meetingLink',
  'registrationMode', 'participationType', 'maxParticipants', 'minAge', 'eligibilityCriteria',
  'registrationFormFields', 'requiredDocuments', 'isFree', 'ticketTypes', 'typeSpecific',
  'contactPerson', 'contactEmail', 'phoneNumber', 'termsAndConditions', 'cancellationPolicy',
  'faqs', 'socialLinks',
];

function pick(payload) {
  const result = {};
  for (const key of ALLOWED_FIELDS) {
    if (payload[key] !== undefined) result[key] = payload[key];
  }
  return result;
}

function validateRegistrationConfiguration(payload) {
  const fieldTypes = new Set(['text', 'email', 'number', 'date', 'url', 'tel', 'textarea', 'select', 'checkbox']);
  if (payload.registrationFormFields !== undefined) {
    if (!Array.isArray(payload.registrationFormFields)) return 'Registration form fields must be an array';
    const labels = new Set();
    for (const field of payload.registrationFormFields) {
      if (!field || typeof field.label !== 'string' || !field.label.trim()) {
        return 'Each registration field needs a label';
      }
      if (labels.has(field.label.trim())) return 'Registration field labels must be unique';
      labels.add(field.label.trim());
      if (field.type && !fieldTypes.has(field.type)) return `Unsupported registration field type: ${field.type}`;
      if (field.required !== undefined && typeof field.required !== 'boolean') {
        return `The required setting for ${field.label} must be true or false`;
      }
      if (field.type === 'select' && (
        !Array.isArray(field.options) ||
        field.options.length === 0 ||
        field.options.some((option) => typeof option !== 'string' || !option.trim())
      )) {
        return `Select field ${field.label} needs at least one valid option`;
      }
    }
  }

  if (payload.requiredDocuments !== undefined) {
    if (!Array.isArray(payload.requiredDocuments)) return 'Required documents must be an array';
    const labels = new Set();
    for (const document of payload.requiredDocuments) {
      if (!document || typeof document.label !== 'string' || !document.label.trim()) {
        return 'Each required document needs a label';
      }
      if (labels.has(document.label.trim())) return 'Document labels must be unique';
      labels.add(document.label.trim());
      if (document.required !== undefined && typeof document.required !== 'boolean') {
        return `The required setting for ${document.label} must be true or false`;
      }
    }
  }
  return '';
}

async function eventBusinessAccess(userId, businessId) {
  const access = await getUserBusinessAccess(userId, businessId);
  return access && hasPermission(access.permissions, 'events') ? access : null;
}

async function manageableEvent(userId, eventId) {
  const event = await Event.findById(eventId);
  if (!event) return { event: null, access: null };
  if (event.postedBy && String(event.postedBy) === String(userId)) {
    return { event, access: 'owner' };
  }
  return {
    event,
    access: await eventBusinessAccess(userId, event.business),
  };
}

exports.createEvent = async (req, res) => {
  try {
    const access = await eventBusinessAccess(req.userId, req.body.businessId);
    if (!access) {
      const user = await User.findById(req.userId).select('plan planExpiresAt');
      const expired =
        user?.planExpiresAt && new Date(user.planExpiresAt) <= new Date();
      if (!user || expired || user.plan !== 'premium') {
        return res.status(403).json({
          error: 'You must be a verified business or a Nexora Premium member to create events',
        });
      }
    }
    const business = access?.business;
    const payload = pick(req.body);
    const configurationError = validateRegistrationConfiguration(payload);
    if (configurationError) return res.status(400).json({ error: configurationError });
    if (!payload.eventType || !payload.title || !payload.description || !payload.eventStart || !payload.eventEnd || !payload.mode) {
      return res.status(400).json({ error: 'Missing required event fields' });
    }
    const status = req.body.status === 'Published' ? 'Published' : 'Draft';
    const event = await Event.create({
      ...payload,
      business: business?._id || null,
      postedBy: req.userId,
      posterType: business ? 'business' : 'user',
      createdBy: req.userId,
      status,
      publishedAt: status === 'Published' ? new Date() : undefined,
    });
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const { event, access } = await manageableEvent(req.userId, req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!access) return res.status(403).json({ error: 'You do not have permission to manage this event' });
    const payload = pick(req.body);
    const configurationError = validateRegistrationConfiguration(payload);
    if (configurationError) return res.status(400).json({ error: configurationError });
    Object.assign(event, payload);
    if (req.body.status && ['Draft', 'PendingReview', 'Published', 'Ongoing', 'Completed', 'Cancelled'].includes(req.body.status)) {
      event.status = req.body.status;
      if (req.body.status === 'Published' && !event.publishedAt) event.publishedAt = new Date();
    }
    await event.save();
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    const { event, access } = await manageableEvent(req.userId, req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!access) return res.status(403).json({ error: 'You do not have permission to manage this event' });
    await event.deleteOne();
    await Promise.all([
      EventRegistration.deleteMany({ event: event._id }),
      EventScore.deleteMany({ event: event._id }),
    ]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMyEvents = async (req, res) => {
  try {
    const access = await eventBusinessAccess(req.userId, req.query.businessId);
    const filter = access
      ? { $or: [{ business: access.business._id }, { postedBy: req.userId }] }
      : { postedBy: req.userId };
    const events = await Event.find(filter).sort({ createdAt: -1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPublicEvents = async (req, res) => {
  try {
    const filter = { status: { $in: ['Published', 'Ongoing'] } };
    if (req.query.type) filter.eventType = req.query.type;
    if (req.query.q) {
      const escaped = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { category: { $regex: escaped, $options: 'i' } },
      ];
    }
    const events = await Event.find(filter)
      .populate('business', 'brandName legalName logoUrl')
      .populate('postedBy', 'name profileImageUrl plan')
      .sort({ eventStart: 1 })
      .limit(100);
    res.json(events.map((event) => {
      const data = event.toObject();
      delete data.meetingLink;
      return data;
    }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('business', 'brandName legalName logoUrl fullAddress website')
      .populate('postedBy', 'name profileImageUrl plan')
      .populate('judges.user', 'name profileImageUrl occupation');
    if (!event) return res.status(404).json({ error: 'Event not found' });
    const data = event.toObject();
    if (req.userId) {
      const registration = await EventRegistration.findOne({
        event: event._id,
        user: req.userId,
        status: 'Approved',
      });
      if (!registration) delete data.meetingLink;
    } else {
      delete data.meetingLink;
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.registerForEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!['Published', 'Ongoing'].includes(event.status)) return res.status(400).json({ error: 'Event is not open for registration' });
    if (event.registrationStart && new Date() < event.registrationStart) return res.status(400).json({ error: 'Registration has not opened yet' });
    if (event.registrationDeadline && new Date() > event.registrationDeadline) return res.status(400).json({ error: 'Registration deadline passed' });

    const existing = await EventRegistration.findOne({ event: event._id, user: req.userId });
    if (existing) return res.status(409).json({ error: 'Already registered' });

    const formAnswers = req.body.formAnswers && typeof req.body.formAnswers === 'object' && !Array.isArray(req.body.formAnswers)
      ? req.body.formAnswers
      : {};
    const validatedAnswers = {};
    for (const field of event.registrationFormFields || []) {
      const answer = formAnswers[field.label];
      if (answer !== undefined && answer !== null && typeof answer !== 'string' && typeof answer !== 'number' && typeof answer !== 'boolean') {
        return res.status(400).json({ error: `Invalid answer for ${field.label}` });
      }
      if (
        answer != null &&
        ((field.type === 'checkbox' && typeof answer !== 'boolean') ||
          (field.type !== 'checkbox' && typeof answer === 'boolean'))
      ) {
        return res.status(400).json({ error: `Invalid answer for ${field.label}` });
      }
      const missingAnswer = field.type === 'checkbox'
        ? answer !== true
        : answer == null || (typeof answer === 'string' && !answer.trim());
      if (field.required && missingAnswer) {
        return res.status(400).json({ error: `${field.label} is required` });
      }
      if (field.type === 'number' && answer != null && answer !== '' && !Number.isFinite(Number(answer))) {
        return res.status(400).json({ error: `${field.label} must be a number` });
      }
      if (field.type === 'select' && answer != null && answer !== '' && !field.options?.includes(String(answer))) {
        return res.status(400).json({ error: `Invalid option for ${field.label}` });
      }
      if (answer !== undefined) validatedAnswers[field.label] = answer;
    }

    const suppliedDocuments = Array.isArray(req.body.documents) ? req.body.documents : [];
    const documents = [];
    for (const document of event.requiredDocuments || []) {
      const supplied = suppliedDocuments.find(
        (item) => item?.label === document.label && typeof item.url === 'string' && item.url.trim()
      );
      if (document.required && !supplied) {
        return res.status(400).json({ error: `${document.label} document is required` });
      }
      if (supplied) documents.push({ label: document.label, url: supplied.url.trim() });
    }

    if (event.participationType === 'Team' && !String(req.body.teamName || '').trim()) {
      return res.status(400).json({ error: 'Team name is required' });
    }
    if (!event.isFree && event.ticketTypes?.length) {
      const ticketExists = event.ticketTypes.some((ticket) => ticket.name === req.body.ticketType);
      if (!ticketExists) return res.status(400).json({ error: 'Please select a valid ticket type' });
    }

    const count = await EventRegistration.countDocuments({
      event: event._id,
      status: { $in: ['Approved', 'Pending'] },
    });
    if (event.maxParticipants && count >= event.maxParticipants) return res.status(409).json({ error: 'Event is full' });
    const registration = await EventRegistration.create({
      event: event._id,
      user: req.userId,
      teamName: event.participationType === 'Team' ? req.body.teamName.trim() : undefined,
      teamMembers: req.body.teamMembers || [],
      formAnswers: validatedAnswers,
      documents,
      ticketType: req.body.ticketType,
      paymentStatus: event.isFree ? 'NotRequired' : 'Pending',
      status: event.registrationMode === 'Open' ? 'Approved' : 'Pending',
    });
    res.status(201).json(registration);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getEventRegistrations = async (req, res) => {
  try {
    const { event, access } = await manageableEvent(req.userId, req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!access) return res.status(403).json({ error: 'You do not have permission to manage business events' });
    const registrations = await EventRegistration.find({ event: event._id })
      .populate('user', 'name email profileImageUrl occupation')
      .sort({ createdAt: -1 });
    res.json(registrations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateRegistrationStatus = async (req, res) => {
  try {
    const { event, access } = await manageableEvent(req.userId, req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!access) return res.status(403).json({ error: 'You do not have permission to manage business events' });
    if (!['Pending', 'Approved', 'Rejected', 'Cancelled'].includes(req.body.status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const registration = await EventRegistration.findOneAndUpdate(
      { _id: req.params.regId, event: event._id },
      { status: req.body.status },
      { new: true },
    );
    if (!registration) return res.status(404).json({ error: 'Registration not found' });
    res.json(registration);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.searchJudges = async (req, res) => {
  try {
    const access = await eventBusinessAccess(req.userId, req.query.businessId);
    if (!access) return res.status(403).json({ error: 'You do not have permission to manage business events' });
    const business = access.business;
    if (!business.followers?.length) return res.json([]);
    const filter = { _id: { $in: business.followers } };
    if (req.query.q) {
      const escaped = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { occupation: { $regex: escaped, $options: 'i' } },
      ];
    }
    const users = await User.find(filter).select('name occupation profileImageUrl bio').limit(20);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.inviteJudge = async (req, res) => {
  try {
    const { event, access } = await manageableEvent(req.userId, req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!access) return res.status(403).json({ error: 'You do not have permission to manage business events' });
    const business = access.business;
    if (!includesId(business.followers, req.params.judgeId)) {
      return res.status(403).json({ error: 'User must follow your company to be invited' });
    }
    if (event.judges.some((judge) => String(judge.user) === String(req.params.judgeId))) {
      return res.status(409).json({ error: 'Already invited' });
    }
    event.judges.push({ user: req.params.judgeId, status: 'Invited', invitedAt: new Date() });
    await event.save();
    await pushNotification(req.params.judgeId, {
      type: 'event_judge_invite',
      sender: req.userId,
      message: `You have been invited to judge "${event.title}".`,
      targetType: 'event',
      targetId: event._id,
      eventId: event._id,
    }, 'events');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.respondToJudgeInvite = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    const entry = event.judges.find((judge) => String(judge.user) === String(req.userId));
    if (!entry) return res.status(404).json({ error: 'No invite found' });
    if (entry.status !== 'Invited') return res.status(400).json({ error: 'Already responded' });
    entry.status = req.body.accept ? 'Accepted' : 'Declined';
    entry.respondedAt = new Date();
    await event.save();
    const business = await Business.findById(event.business).select('owner');
    if (business?.owner) {
      await pushNotification(business.owner, {
        type: entry.status === 'Accepted' ? 'event_judge_accepted' : 'event_judge_declined',
        sender: req.userId,
        message: `${entry.status === 'Accepted' ? 'accepted' : 'declined'} your judge invitation for "${event.title}".`,
        targetType: 'event',
        targetId: event._id,
        eventId: event._id,
      }, 'events');
    }
    res.json({ success: true, status: entry.status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.submitScore = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    const judge = event.judges.find((item) => String(item.user) === String(req.userId) && item.status === 'Accepted');
    if (!judge) return res.status(403).json({ error: 'You are not an accepted judge for this event' });
    if (!req.body.participantId) return res.status(400).json({ error: 'participantId is required' });
    const criteria = Array.isArray(req.body.criteria) ? req.body.criteria : [];
    const total = criteria.reduce((sum, item) => sum + (Number(item.score) || 0), 0);
    const score = await EventScore.findOneAndUpdate(
      { event: event._id, judge: req.userId, participant: req.body.participantId },
      {
        event: event._id,
        judge: req.userId,
        participant: req.body.participantId,
        registration: req.body.registrationId,
        criteria,
        total,
        comment: req.body.comment || '',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    res.json(score);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getEventScores = async (req, res) => {
  try {
    const scores = await EventScore.find({ event: req.params.id })
      .populate('judge', 'name profileImageUrl')
      .populate('participant', 'name profileImageUrl');
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getResults = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!event.resultsPublished) return res.status(403).json({ error: 'Results are not published' });
    const results = await EventScore.aggregate([
      { $match: { event: event._id } },
      { $group: { _id: '$participant', total: { $avg: '$total' } } },
      { $sort: { total: -1 } },
    ]);
    await User.populate(results, { path: '_id', select: 'name profileImageUrl' });
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.publishResults = async (req, res) => {
  try {
    const { event, access } = await manageableEvent(req.userId, req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (!access) return res.status(403).json({ error: 'You do not have permission to manage business events' });
    event.resultsPublished = true;
    event.resultsPublishedAt = new Date();
    event.status = 'Completed';
    await event.save();
    const registrations = await EventRegistration.find({ event: event._id, status: 'Approved' }).select('user');
    const recipientIds = registrations.map((item) => item.user);
    if (recipientIds.length) {
      await User.updateMany(
        {
          _id: { $in: recipientIds },
          isBlocked: { $ne: true },
          isDeactivated: { $ne: true },
          'settings.notifications.events': { $ne: false },
        },
        { $push: { notifications: {
        type: 'event_result',
        sender: req.userId,
        message: `Results are published for "${event.title}".`,
        targetType: 'event',
        targetId: event._id,
        eventId: event._id,
        isRead: false,
        createdAt: new Date(),
        } } },
      );
    }
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
