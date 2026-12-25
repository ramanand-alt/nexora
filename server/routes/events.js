const express = require('express');
const router = express.Router();
const events = require('../controllers/eventController');
const { requireAuth } = require('../middleware/auth');
const { optionalAuth } = require('../middleware/optionalAuth');

router.get('/', optionalAuth, events.getPublicEvents);
router.get('/my/list', requireAuth, events.getMyEvents);
router.post('/', requireAuth, events.createEvent);
router.get('/judges/search', requireAuth, events.searchJudges);
router.get('/:id', optionalAuth, events.getEventById);
router.put('/:id', requireAuth, events.updateEvent);
router.delete('/:id', requireAuth, events.deleteEvent);
router.post('/:id/register', requireAuth, events.registerForEvent);
router.get('/:id/registrations', requireAuth, events.getEventRegistrations);
router.put('/:id/registrations/:regId', requireAuth, events.updateRegistrationStatus);
router.post('/:id/judges/:judgeId/invite', requireAuth, events.inviteJudge);
router.post('/:id/judge-response', requireAuth, events.respondToJudgeInvite);
router.post('/:id/scores', requireAuth, events.submitScore);
router.get('/:id/scores', requireAuth, events.getEventScores);
router.get('/:id/results', optionalAuth, events.getResults);
router.post('/:id/publish-results', requireAuth, events.publishResults);

module.exports = router;
