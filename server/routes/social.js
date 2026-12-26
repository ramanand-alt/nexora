// server/routes/social.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^(image|video)\//.test(file.mimetype) || file.mimetype === 'application/pdf';
    cb(ok ? null : new Error('Unsupported file type'), ok);
  },
});

const socialController = require('../controllers/socialController');
const promotionController = require('../controllers/promotionController');
const businessAccessController = require('../controllers/businessAccessController');
const businessController = require('../controllers/businessController');
const searchController = require('../controllers/searchController');
const ratingController = require('../controllers/ratingController');
const { requireAuth } = require('../middleware/auth');
const { optionalAuth } = require('../middleware/optionalAuth');

// ---- specific routes FIRST ----
router.get('/posts/saved/my', requireAuth, socialController.getMySavedPosts);
router.get('/search', optionalAuth, searchController.unifiedSearch);
router.get('/companies/trending', optionalAuth, socialController.getTrendingCompanies);
router.get('/events/upcoming', optionalAuth, socialController.getUpcomingEvents);
router.get('/posts/:id/likers', optionalAuth, socialController.getPostLikers);
router.get('/applications/my', requireAuth, socialController.getMyApplications);
router.get('/business/my', requireAuth, socialController.getMyBusiness);
router.get('/business/dashboard', requireAuth, businessController.getBusinessDashboard);

// ---- generic posts ----
router.post('/promote', requireAuth, socialController.promoteToPost);
router.get('/promote/preview', requireAuth, promotionController.previewItem);
router.post('/promote/estimate', requireAuth, promotionController.estimateCost);
router.post('/promote/draft', requireAuth, promotionController.promoteDraft);
router.post('/promote/pay', requireAuth, promotionController.payPromotion);
router.post('/promote/confirm-khalti', requireAuth, promotionController.confirmKhaltiPromotion);
router.get('/promote/my', requireAuth, promotionController.myPromotions);
router.get('/promote/:id', requireAuth, promotionController.getPromotion);
router.post('/posts', requireAuth, socialController.createPost);
router.get('/posts', optionalAuth, socialController.getPosts);
router.get('/posts/:id', optionalAuth, socialController.getPostById);
router.get('/posts/user/:id', requireAuth, socialController.getUserPosts);
router.patch('/posts/:id', requireAuth, socialController.updatePost);
router.delete('/posts/:id', requireAuth, socialController.deletePost);
router.patch('/posts/:id/visibility', requireAuth, socialController.updatePostVisibility);
router.put('/posts/:id/like', requireAuth, socialController.toggleLike);
router.put('/posts/:id/save', requireAuth, socialController.toggleSave);
router.post('/posts/:id/comment', requireAuth, socialController.addComment);
router.put('/posts/:id/comments/:commentId/like', requireAuth, socialController.toggleCommentLike);
router.post('/posts/:id/comments/:commentId/replies', requireAuth, socialController.replyToComment);
router.delete('/posts/:id/comments/:commentId', requireAuth, socialController.deleteComment);
router.delete('/posts/:id/comments/:commentId/replies/:replyId', requireAuth, socialController.deleteCommentReply);
router.put('/posts/:id/share', requireAuth, socialController.sharePost);
router.put('/posts/:id/view', requireAuth, socialController.incrementView);
router.put('/posts/:id/seen', requireAuth, socialController.markPostSeen);

// ---- users / network ----
router.post('/follow/:id', requireAuth, socialController.toggleFollow);
router.get('/businesses', optionalAuth, socialController.getBusinesses);
router.get('/business/managers/search', requireAuth, businessAccessController.searchUsers);
router.get('/business/:id/managers', requireAuth, businessAccessController.listManagers);
router.post('/business/:id/managers', requireAuth, businessAccessController.addManager);
router.patch('/business/:id/managers/:userId', requireAuth, businessAccessController.updateManager);
router.delete('/business/:id/managers/:userId', requireAuth, businessAccessController.removeManager);
router.get('/business/:id/my-access', requireAuth, businessAccessController.myAccess);
router.get('/business/:id/profile', optionalAuth, socialController.getBusinessProfile);
router.get('/business/:id/posts', optionalAuth, socialController.getBusinessPosts);
router.get('/business/:id/jobs', optionalAuth, socialController.getBusinessJobs);
router.post('/business/:id/follow', requireAuth, socialController.toggleBusinessFollow);
router.get('/user/:id', optionalAuth, socialController.getUserProfile);
router.post('/user/:id/rate', requireAuth, ratingController.rateUser);
router.delete('/user/:id/rate', requireAuth, ratingController.deleteRating);
router.get('/user/:id/ratings', optionalAuth, ratingController.getUserRatings);
router.get('/user/:id/my-rating', requireAuth, ratingController.getMyRatingOf);
router.get('/suggestions', requireAuth, socialController.getSuggestions);
router.get('/network', requireAuth, socialController.getNetwork);
router.get('/notifications', requireAuth, socialController.getNotifications);
router.put('/notifications/read', requireAuth, socialController.markNotificationsRead);
router.put('/settings', requireAuth, socialController.updateSettings);
router.get('/blocked', requireAuth, socialController.getBlockedUsers);
router.post('/block/:id', requireAuth, socialController.blockUser);
router.delete('/block/:id', requireAuth, socialController.unblockUser);

// ---- business ----
router.post('/business/register', requireAuth, socialController.registerBusiness);
router.patch('/business/banner', requireAuth, socialController.updateBusinessBanner);
router.post('/business/upload', requireAuth, upload.single('file'), socialController.uploadBusinessDoc);
router.post('/business/jobs', requireAuth, businessController.createJob);
router.delete('/business/jobs/:id', requireAuth, businessController.deleteJob);
router.put('/business/applications/:id', requireAuth, businessController.updateApplicationStatus);

// ---- jobs ----
router.get('/jobs', optionalAuth, socialController.getAllJobs);
router.get('/jobs/my/list', requireAuth, socialController.getMyJobs);
router.get('/jobs/:id', optionalAuth, socialController.getJobDetails);
router.post('/jobs/:jobId/apply', requireAuth, socialController.submitApplication);
router.put('/jobs/:id/like', requireAuth, socialController.toggleJobLike);
router.put('/jobs/:id/save', requireAuth, socialController.toggleJobSave);
router.post('/jobs/:id/comment', requireAuth, socialController.addJobComment);
router.put('/jobs/:id/share', requireAuth, socialController.shareJob);

// ---- stories ----
router.post('/stories/upload-signature', requireAuth, socialController.createStoryUploadSignature);
router.post('/stories', requireAuth, socialController.createStory);
router.get('/stories', requireAuth, socialController.getStories);
router.get('/stories/user/:userId', requireAuth, socialController.getStoriesByUser);
router.get('/stories/:id/viewers', requireAuth, socialController.getStoryViewers);
router.get('/stories/:id', requireAuth, socialController.getStoryById);
router.put('/stories/:id/seen', requireAuth, socialController.markStorySeen);

module.exports = router;