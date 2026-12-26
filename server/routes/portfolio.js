const express = require('express');
const router = express.Router();
const controller = require('../controllers/portfolioController');
const { requireAuth } = require('../middleware/auth');
const premiumOnly = require('../middleware/premiumOnly');

router.get('/me', requireAuth, premiumOnly, controller.getMine);
router.put('/me', requireAuth, premiumOnly, controller.updateMine);
router.post('/me/toggle', requireAuth, premiumOnly, controller.toggleEnabled);
router.get('/me/analytics', requireAuth, premiumOnly, controller.getAnalytics);
router.get('/me/messages', requireAuth, premiumOnly, controller.getMyMessages);
router.put('/me/messages/:id/read', requireAuth, premiumOnly, controller.markMessageRead);
router.delete('/me/messages/:id', requireAuth, premiumOnly, controller.deleteMessage);

for (const key of ['projects', 'services', 'certificates', 'testimonials', 'posts']) {
  router.post(`/me/${key}`, requireAuth, premiumOnly, controller[`add_${key}`]);
  router.put(`/me/${key}/:id`, requireAuth, premiumOnly, controller[`update_${key}`]);
  router.delete(`/me/${key}/:id`, requireAuth, premiumOnly, controller[`remove_${key}`]);
}

router.get('/public/:slug', controller.getPublicBySlug);
router.get('/public/:slug/blog/:postSlug', controller.getPublicPost);
router.post('/public/:slug/contact', controller.submitContact);
router.post('/public/:slug/projects/:projectId/view', controller.trackProjectView);
router.post('/public/:slug/cv-download', controller.trackCvDownload);

module.exports = router;
