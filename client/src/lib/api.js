import { compressImage } from './imageCompress';

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000')
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

async function request(path, { method = 'GET', body, token, formData, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let requestBody;
  if (formData !== undefined) {
    requestBody = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: requestBody,
    signal,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.detail && data.detail !== data.error
      ? `${data.error || 'Request failed'}: ${data.detail}`
      : data.error || `Request failed (${res.status})`;
      const error = new Error(message);
      error.status = res.status;
      error.data = data;
      throw error;
  }
  return data;
}

export const api = {
  getPlans: (token) => request('/api/plans', { token }),
  getMyPlan: (token) => request('/api/plans/my', { token }),
  subscribePlan: (data, token) =>
    request('/api/plans/subscribe', { method: 'POST', body: data, token }),
  initiatePlanQr: (data, token) =>
    request('/api/plans/initiate-qr', { method: 'POST', body: data, token }),
  submitQrReceipt: (data, token) =>
    request('/api/plans/qr-receipt', { method: 'POST', body: data, token }),
  planPaymentStatus: (id, token) =>
    request(`/api/plans/payment-status/${id}`, { token }),
  requestOTP: (email, mobile) => request('/api/auth/request-otp', { method: 'POST', body: { email, mobile } }),
  verifyOTP: (email, otp) => request('/api/auth/verify-otp', { method: 'POST', body: { email, otp } }),
  signup: (payload) => request('/api/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  googleLogin: (credential) =>
    request('/api/auth/google', { method: 'POST', body: { credential } }),
  searchUsers: (query, token) =>
    request(`/api/auth/search?q=${encodeURIComponent(query)}`, { token }),
  checkUsername: (username, token) =>
    request(`/api/auth/username/check?u=${encodeURIComponent(username)}`, { token }),
  usernameSuggestions: (query, token) =>
    request(`/api/auth/username/suggestions?q=${encodeURIComponent(query)}`, { token }),
  updateAccount: (data, token) =>
    request('/api/auth/account', { method: 'PUT', body: data, token }),
  me: (token) => request('/api/auth/me', { token }),
  khaltiInitiate: (amount, token) =>
    request('/api/wallet/khalti/initiate', { method: 'POST', body: { amount }, token }),
  khaltiVerify: (pidx, token) =>
    request('/api/wallet/khalti/verify', { method: 'POST', body: { pidx }, token }),
  sendCoins: (payload, token) =>
    request('/api/wallet/send', { method: 'POST', body: payload, token }),
  getWalletTransactions: (token) =>
    request('/api/wallet/transactions', { token }),
  searchWalletUsers: (q, token) =>
    request(`/api/wallet/search-users?q=${encodeURIComponent(q || '')}`, { token }),
  mpinStatus: (token) => request('/api/auth/mpin/status', { token }),
  setupMpin: (mpin, token) =>
    request('/api/auth/mpin/setup', { method: 'POST', body: { mpin }, token }),
  changeMpin: (currentMpin, newMpin, token) =>
    request('/api/auth/mpin/change', {
      method: 'POST',
      body: { currentMpin, newMpin },
      token,
    }),
  listLinkedWallets: (token) => request('/api/wallet/linked', { token }),
  addLinkedWallet: (data, token) =>
    request('/api/wallet/linked', { method: 'POST', body: data, token }),
  updateLinkedWallet: (id, data, token) =>
    request(`/api/wallet/linked/${id}`, { method: 'PATCH', body: data, token }),
  removeLinkedWallet: (id, token) =>
    request(`/api/wallet/linked/${id}`, { method: 'DELETE', token }),
  toggleFollow: (id, token) => request(`/api/social/follow/${id}`, { method: 'POST', token }),
  getUserById: (id, token) => request(`/api/social/user/${id}`, { token }),
  getUserProfile: (identifier, token) =>
    request(`/api/social/user/${encodeURIComponent(identifier)}`, { token }),
  rateUser: (id, data, token) => request(`/api/social/user/${id}/rate`, { method: 'POST', body: data, token }),
  deleteRating: (id, token) => request(`/api/social/user/${id}/rate`, { method: 'DELETE', token }),
  getUserRatings: (id, token) => request(`/api/social/user/${id}/ratings`, { token }),
  getMyRatingOf: (id, token) => request(`/api/social/user/${id}/my-rating`, { token }),
  getSuggestions: (token) => request('/api/social/suggestions', { token }),
  getAllJobs: (token) => request('/api/social/jobs', { token }),
  getMyJobs: (token) => request('/api/social/jobs/my/list', { token }),
  getBusinessJobs: (id, token) => request(`/api/social/business/${id}/jobs`, { token }),
  getMyApplications: (token) =>
    request('/api/social/applications/my', { token }),

  // Feedback
  submitFeedback: (formData, token) =>
    request('/api/feedback', { method: 'POST', formData, token }),
  getMyFeedback: (token) => request('/api/feedback/my', { token }),

  getMySavedPosts: (token) =>
    request('/api/social/posts/saved/my', { token }),
  getPosts: (token, tab = 'foryou') => request(`/api/social/posts?tab=${tab}`, { token }),
  getPostById: (id, token) => request(`/api/social/posts/${id}`, { token }),
  markPostSeen: (id, token) =>
    request(`/api/social/posts/${id}/seen`, { method: 'PUT', token }),
  incrementView: (postId, token) => request(`/api/social/posts/${postId}/view`, { method: 'PUT', token }),
  getUserPosts: (id, token) => request(`/api/social/posts/user/${id}`, { token }),
  getNotifications: (token) => request('/api/social/notifications', { token }),
  markNotificationsRead: (token) => request('/api/social/notifications/read', { method: 'PUT', token }),
  toggleLike: (id, token) => request(`/api/social/posts/${id}/like`, { method: 'PUT', token }),
  addComment: (id, text, token) => request(`/api/social/posts/${id}/comment`, { method: 'POST', body: { text }, token }),
  toggleCommentLike: (postId, commentId, token) =>
    request(`/api/social/posts/${postId}/comments/${commentId}/like`, { method: 'PUT', token }),
  replyToComment: (postId, commentId, text, token) =>
    request(`/api/social/posts/${postId}/comments/${commentId}/replies`, { method: 'POST', body: { text }, token }),
  deleteComment: (postId, commentId, token) =>
    request(`/api/social/posts/${postId}/comments/${commentId}`, { method: 'DELETE', token }),
  deleteCommentReply: (postId, commentId, replyId, token) =>
    request(`/api/social/posts/${postId}/comments/${commentId}/replies/${replyId}`, { method: 'DELETE', token }),
  sharePost: (id, token) => request(`/api/social/posts/${id}/share`, { method: 'PUT', token }),
  toggleSave: (id, token) => request(`/api/social/posts/${id}/save`, { method: 'PUT', token }),
  updatePostVisibility: (postId, visibility, token) =>
    request(`/api/social/posts/${postId}/visibility`, {
      method: 'PATCH',
      body: { visibility },
      token,
    }),
  updateSettings: (settings, token) => request('/api/social/settings', { method: 'PUT', body: { settings }, token }),
  getBlockedUsers: (token) => request('/api/social/blocked', { token }),
  blockUser: (id, token) => request(`/api/social/block/${id}`, { method: 'POST', token }),
  unblockUser: (id, token) => request(`/api/social/block/${id}`, { method: 'DELETE', token }),
  changePassword: (data, token) =>
    request('/api/auth/change-password', { method: 'PUT', body: data, token }),
  deactivateAccount: (data, token) =>
    request('/api/auth/account/deactivate', { method: 'POST', body: data, token }),
  requestDeletionOTP: (token) =>
    request('/api/auth/account/deletion-otp', { method: 'POST', token }),
  reactivateAccount: (token) =>
    request('/api/auth/account/reactivate', { method: 'POST', token }),
  requestDeletion: (data, token) =>
    request('/api/auth/account/delete', { method: 'POST', body: data, token }),

  getMyBusiness: (token) => request('/api/social/business/my', { token }),
  registerBusiness: (data, token) => request('/api/social/business/register', { method: 'POST', body: data, token }),
  listBusinessManagers: (id, token) => request(`/api/social/business/${id}/managers`, { token }),
  addBusinessManager: (id, userId, permissions, token) =>
    request(`/api/social/business/${id}/managers`, { method: 'POST', body: { userId, permissions }, token }),
  updateBusinessManager: (id, userId, permissions, token) =>
    request(`/api/social/business/${id}/managers/${userId}`, { method: 'PATCH', body: { permissions }, token }),
  removeBusinessManager: (id, userId, token) =>
    request(`/api/social/business/${id}/managers/${userId}`, { method: 'DELETE', token }),
  businessMyAccess: (id, token) => request(`/api/social/business/${id}/my-access`, { token }),
  searchUsersForManager: (query, token) =>
    request(`/api/social/business/managers/search?q=${encodeURIComponent(query || '')}`, { token }),
  updateBusinessBanner: (bannerUrl, token) =>
    request('/api/social/business/banner', { method: 'PATCH', body: { bannerUrl }, token }),
  getBusinessDashboard: (token, businessId) =>
    request(`/api/social/business/dashboard${businessId ? `?businessId=${encodeURIComponent(businessId)}` : ''}`, { token }),
  createJob: (data, token) => request('/api/social/business/jobs', { method: 'POST', body: data, token }),
  deleteJob: (id, businessId, token) => request(`/api/social/business/jobs/${id}`, { method: 'DELETE', body: { businessId }, token }),
  updateApplicationStatus: (id, data, token) => request(`/api/social/business/applications/${id}`, { method: 'PUT', body: data, token }),
  getJobDetails: (id, token) => request(`/api/social/jobs/${id}`, { token }),
  toggleJobLike: (id, token) => request(`/api/social/jobs/${id}/like`, { method: 'PUT', token }),
  toggleJobSave: (id, token) => request(`/api/social/jobs/${id}/save`, { method: 'PUT', token }),
  addJobComment: (id, text, token) => request(`/api/social/jobs/${id}/comment`, { method: 'POST', body: { text }, token }),
  shareJob: (id, token) => request(`/api/social/jobs/${id}/share`, { method: 'PUT', token }),
  submitApplication: (jobId, data, token) => request(`/api/social/jobs/${jobId}/apply`, { method: 'POST', body: data, token }),

  getStories: (token) => request('/api/social/stories', { token }),
  getStoriesByUser: (userId, token) =>
    request(`/api/social/stories/user/${userId}`, { token }),
  getStoryById: (id, token) => request(`/api/social/stories/${id}`, { token }),
  getNetwork: (token) => request('/api/social/network', { token }),
  updateProfile: (data, token) => request('/api/auth/update-profile', { method: 'PUT', body: data, token }),

  createStoryUploadSignature: (mediaType, token, folder = 'nexora_stories') =>
    request('/api/social/stories/upload-signature', {
      method: 'POST',
      body: { mediaType, folder },
      token,
    }),
  uploadStoryMedia: async (file, mediaType, token, visibility = 'public') => {
    const normalizedMediaType = mediaType === 'video'
      ? 'video'
      : mediaType === 'photo'
        ? 'image'
        : 'image';
    const uploadAuth = await api.createStoryUploadSignature(normalizedMediaType, token);
    const toUpload = normalizedMediaType === 'image' ? await compressImage(file) : file;
    const formData = new FormData();
    formData.append('file', toUpload);
    formData.append('api_key', uploadAuth.apiKey);
    formData.append('timestamp', String(uploadAuth.timestamp));
    formData.append('folder', uploadAuth.folder);
    formData.append('signature', uploadAuth.signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(uploadAuth.cloudName)}/${normalizedMediaType}/upload`,
      { method: 'POST', body: formData }
    );
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error?.message || `Cloudinary upload failed (${response.status})`);
    }
    if (!result.secure_url) {
      throw new Error('Cloudinary did not return a media URL');
    }

    return request('/api/social/stories', {
      method: 'POST',
      body: { mediaUrl: result.secure_url, mediaType: normalizedMediaType, visibility },
      token,
    });
  },

  updatePost: (postId, body, token) =>
    request(`/api/social/posts/${postId}`, { method: 'PATCH', body, token }),
  deletePost: (postId, token) =>
    request(`/api/social/posts/${postId}`, { method: 'DELETE', token }),
  createPost: (body, token) =>
    request('/api/social/posts', { method: 'POST', body, token }),
  promoteToPost: (type, refId, token, businessId) =>
    request('/api/social/promote', {
      method: 'POST',
      body: { type, refId, businessId },
      token,
    }),
  promotePreview: (type, id, token) =>
    request(`/api/social/promote/preview?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`, { token }),
  promoteEstimate: (itemType, durationDays, token) =>
    request('/api/social/promote/estimate', { method: 'POST', body: { itemType, durationDays }, token }),
  promoteDraft: (data, token) =>
    request('/api/social/promote/draft', { method: 'POST', body: data, token }),
  payPromotion: (promotionId, paymentMethod, token) =>
    request('/api/social/promote/pay', { method: 'POST', body: { promotionId, paymentMethod }, token }),
  getPromotion: (id, token) => request(`/api/social/promote/${id}`, { token }),
  confirmKhaltiPromotion: (pidx, token) =>
    request('/api/social/promote/confirm-khalti', { method: 'POST', body: { pidx }, token }),
  myPromotions: (token) => request('/api/social/promote/my', { token }),
  uploadPostMedia: async (file, mediaType, token) => {
    const normalizedMediaType = mediaType === 'video'
      ? 'video'
      : mediaType === 'photo'
        ? 'image'
        : 'image';
    const toUpload = normalizedMediaType === 'image' ? await compressImage(file) : file;
    const uploadAuth = await api.createStoryUploadSignature(normalizedMediaType, token, 'nexora_posts');
    const formData = new FormData();
    formData.append('file', toUpload);
    formData.append('api_key', uploadAuth.apiKey);
    formData.append('timestamp', String(uploadAuth.timestamp));
    formData.append('folder', uploadAuth.folder);
    formData.append('signature', uploadAuth.signature);
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(uploadAuth.cloudName)}/${normalizedMediaType}/upload`,
      { method: 'POST', body: formData }
    );
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error?.message || `Cloudinary upload failed (${response.status})`);
    if (!result.secure_url) throw new Error('Cloudinary did not return a URL');
    return result.secure_url;
  },
  uploadBusinessDoc: (file, token) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/social/business/upload', { method: 'POST', formData, token });
  },

  // Chat
  getConversations: (tab = 'all', token) =>
    request(`/api/chat/conversations?tab=${encodeURIComponent(tab)}`, { token }),
  getMessages: (userId, token) =>
    request(`/api/chat/${userId}/messages`, { token }),
  sendMessage: (userId, text, token) =>
    request(`/api/chat/${userId}/messages`, { method: 'POST', body: { text }, token }),
  toggleConversationStar: (conversationId, token) =>
    request(`/api/chat/${conversationId}/star`, { method: 'PUT', token }),
  searchCompanions: (q, token) =>
    request(`/api/chat/search-companions?q=${encodeURIComponent(q || '')}`, { token }),

  // Stories
  markStorySeen: (storyId, token) =>
    request(`/api/social/stories/${storyId}/seen`, { method: 'PUT', token }),
  getStoryViewers: (storyId, token) =>
    request(`/api/social/stories/${storyId}/viewers`, { token }),

  unifiedSearch: (q, token) =>
    request(`/api/social/search?q=${encodeURIComponent(q || '')}`, { token }),
  getPostLikers: (postId, token) =>
    request(`/api/social/posts/${postId}/likers`, { token }),
  getTrendingCompanies: (token) =>
    request('/api/social/companies/trending', { token }),
  getUpcomingEvents: (token) =>
    request('/api/social/events/upcoming', { token }),

  // Events
  createEventUploadSignature: (folder, mediaType, token) =>
    request('/api/social/stories/upload-signature', {
      method: 'POST',
      body: { folder, mediaType },
      token,
    }),
  getPublicEvents: (params = {}, token) => {
    const query = new URLSearchParams(params).toString();
    return request(`/api/events${query ? `?${query}` : ''}`, { token });
  },
  getEvent: (id, token) => request(`/api/events/${id}`, { token }),
  createEvent: (data, token) => request('/api/events', { method: 'POST', body: data, token }),
  recordProfileView: (userId, data, token) =>
    request(`/api/profile-views/${userId}/view`, {
      method: 'POST',
      body: data,
      token,
    }),
  getMyProfileVisitors: (days, token) =>
    request(`/api/profile-views/me/visitors?days=${days}`, { token }),
  getAnalyticsDashboard: (days, token) =>
    request(`/api/analytics/dashboard?days=${days}`, { token }),
  getMyPortfolio: (token) => request('/api/portfolio/me', { token }),
  updateMyPortfolio: (data, token) =>
    request('/api/portfolio/me', { method: 'PUT', body: data, token }),
  togglePortfolio: (enabled, token) =>
    request('/api/portfolio/me/toggle', {
      method: 'POST',
      body: { enabled },
      token,
    }),
  addPortfolioProject: (data, token) =>
    request('/api/portfolio/me/projects', {
      method: 'POST',
      body: data,
      token,
    }),
  updatePortfolioProject: (projectId, data, token) =>
    request(`/api/portfolio/me/projects/${projectId}`, {
      method: 'PUT',
      body: data,
      token,
    }),
  removePortfolioProject: (projectId, token) =>
    request(`/api/portfolio/me/projects/${projectId}`, {
      method: 'DELETE',
      token,
    }),
  addPortfolioService: (data, token) =>
    request('/api/portfolio/me/services', { method: 'POST', body: data, token }),
  updatePortfolioService: (id, data, token) =>
    request(`/api/portfolio/me/services/${id}`, { method: 'PUT', body: data, token }),
  removePortfolioService: (id, token) =>
    request(`/api/portfolio/me/services/${id}`, { method: 'DELETE', token }),
  addPortfolioCertificate: (data, token) =>
    request('/api/portfolio/me/certificates', { method: 'POST', body: data, token }),
  updatePortfolioCertificate: (id, data, token) =>
    request(`/api/portfolio/me/certificates/${id}`, { method: 'PUT', body: data, token }),
  removePortfolioCertificate: (id, token) =>
    request(`/api/portfolio/me/certificates/${id}`, { method: 'DELETE', token }),
  addPortfolioTestimonial: (data, token) =>
    request('/api/portfolio/me/testimonials', { method: 'POST', body: data, token }),
  updatePortfolioTestimonial: (id, data, token) =>
    request(`/api/portfolio/me/testimonials/${id}`, { method: 'PUT', body: data, token }),
  removePortfolioTestimonial: (id, token) =>
    request(`/api/portfolio/me/testimonials/${id}`, { method: 'DELETE', token }),
  addPortfolioPost: (data, token) =>
    request('/api/portfolio/me/posts', { method: 'POST', body: data, token }),
  updatePortfolioPost: (id, data, token) =>
    request(`/api/portfolio/me/posts/${id}`, { method: 'PUT', body: data, token }),
  removePortfolioPost: (id, token) =>
    request(`/api/portfolio/me/posts/${id}`, { method: 'DELETE', token }),
  getPortfolioAnalytics: (days, token) =>
    request(`/api/portfolio/me/analytics?days=${days}`, { token }),
  submitPortfolioContact: (slug, data) =>
    request(`/api/portfolio/public/${encodeURIComponent(slug)}/contact`, {
      method: 'POST',
      body: data,
    }),
  trackPortfolioProjectView: (slug, projectId) =>
    request(`/api/portfolio/public/${encodeURIComponent(slug)}/projects/${projectId}/view`, {
      method: 'POST',
    }),
  trackCvDownload: (slug) =>
    request(`/api/portfolio/public/${encodeURIComponent(slug)}/cv-download`, {
      method: 'POST',
    }),
  getPublicPortfolio: (slug) =>
    request(`/api/portfolio/public/${encodeURIComponent(slug)}`),
  getPublicPortfolioPost: (slug, postSlug) =>
    request(`/api/portfolio/public/${encodeURIComponent(slug)}/blog/${encodeURIComponent(postSlug)}`),
  getPortfolioMessages: (token) =>
    request('/api/portfolio/me/messages', { token }),
  markPortfolioMessageRead: (id, token) =>
    request(`/api/portfolio/me/messages/${id}/read`, {
      method: 'PUT',
      token,
    }),
  deletePortfolioMessage: (id, token) =>
    request(`/api/portfolio/me/messages/${id}`, {
      method: 'DELETE',
      token,
    }),
  updateEvent: (id, data, token) => request(`/api/events/${id}`, { method: 'PUT', body: data, token }),
  deleteEvent: (id, token) => request(`/api/events/${id}`, { method: 'DELETE', token }),
  getMyEvents: (token, businessId) =>
    request(`/api/events/my/list${businessId ? `?businessId=${encodeURIComponent(businessId)}` : ''}`, { token }),
  registerForEvent: (id, data, token) => request(`/api/events/${id}/register`, { method: 'POST', body: data, token }),
  getEventRegistrations: (id, token) => request(`/api/events/${id}/registrations`, { token }),
  updateRegistrationStatus: (id, regId, status, token) =>
    request(`/api/events/${id}/registrations/${regId}`, { method: 'PUT', body: { status }, token }),
  searchJudges: (q, token, businessId) =>
    request(`/api/events/judges/search?q=${encodeURIComponent(q || '')}${businessId ? `&businessId=${encodeURIComponent(businessId)}` : ''}`, { token }),
  inviteJudge: (eventId, judgeId, token) =>
    request(`/api/events/${eventId}/judges/${judgeId}/invite`, { method: 'POST', token }),
  respondToJudgeInvite: (eventId, accept, token) =>
    request(`/api/events/${eventId}/judge-response`, { method: 'POST', body: { accept }, token }),
  submitScore: (eventId, data, token) =>
    request(`/api/events/${eventId}/scores`, { method: 'POST', body: data, token }),
  getEventScores: (eventId, token) => request(`/api/events/${eventId}/scores`, { token }),
  getResults: (eventId, token) => request(`/api/events/${eventId}/results`, { token }),
  publishResults: (eventId, token) => request(`/api/events/${eventId}/publish-results`, { method: 'POST', token }),

  getBusinesses: (q, token) =>
    request(`/api/social/businesses?q=${encodeURIComponent(q || '')}`, { token }),
  getBusinessProfile: (id, token) => request(`/api/social/business/${id}/profile`, { token }),
  getBusinessPosts: (id, token) => request(`/api/social/business/${id}/posts`, { token }),
  toggleBusinessFollow: (id, token) =>
    request(`/api/social/business/${id}/follow`, { method: 'POST', token }),

  // Nexon AI
  nexonAiChat: ({ message, history = [], webSearch = false, platformSearch = true, language = 'en', conversationId, signal } = {}, token) =>
    request('/api/nexon-ai/chat', {
      method: 'POST',
      body: { message, history, webSearch, platformSearch, language, conversationId },
      token,
      signal,
    }),
  nexonAiConversations: (token) =>
    request('/api/nexon-ai/conversations', { token }),
  nexonAiConversation: (id, token) =>
    request(`/api/nexon-ai/conversations/${id}`, { token }),
  nexonAiDeleteConversation: (id, token) =>
    request(`/api/nexon-ai/conversations/${id}`, { method: 'DELETE', token }),
  nexonAiMemories: (token) =>
    request('/api/nexon-ai/memories', { token }),
  nexonAiCreateMemory: (memory, token) =>
    request('/api/nexon-ai/memories', { method: 'POST', body: memory, token }),
  nexonAiDeleteMemory: (id, token) =>
    request(`/api/nexon-ai/memories/${id}`, { method: 'DELETE', token }),
  nexonAiClearMemories: (token) =>
    request('/api/nexon-ai/memories', { method: 'DELETE', token }),
};

async function uploadCloudinaryResource(file, token, folder, resourceType) {
  const mediaType = resourceType === 'raw' ? 'raw' : 'image';
  const uploadAuth = await api.createEventUploadSignature(folder, mediaType, token);
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', uploadAuth.apiKey);
  formData.append('timestamp', String(uploadAuth.timestamp));
  formData.append('folder', uploadAuth.folder);
  formData.append('signature', uploadAuth.signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(uploadAuth.cloudName)}/${resourceType}/upload`,
    { method: 'POST', body: formData }
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error?.message || `Cloudinary upload failed (${response.status})`);
  }
  if (!result.secure_url) {
    throw new Error('Cloudinary did not return a file URL');
  }

  return result.secure_url;
}

export async function uploadImage(file, token, folder = 'nexora_events') {
  if (!file?.type?.startsWith('image/')) {
    throw new Error('Please select an image file');
  }
  return uploadCloudinaryResource(file, token, folder, 'image');
}

export async function uploadEventDocument(file, token) {
  if (!file) throw new Error('Please select a document');
  return uploadCloudinaryResource(file, token, 'nexora_event_docs', 'raw');
}

export async function uploadPortfolioFile(file, token) {
  if (!file) throw new Error('Please select a file');
  const resourceType = file.type === 'application/pdf' ? 'raw' : 'image';
  return uploadCloudinaryResource(file, token, 'nexora_portfolio', resourceType);
}