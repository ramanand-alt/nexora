// server/controllers/socialController.js
const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const Application = require('../models/Application');
const Business = require('../models/Business');
const Story = require('../models/Story');
const Job = require('../models/Job');
const Event = require('../models/Event');
const cloudinary = require('cloudinary').v2;
const { includesId, removeId } = require('../utils/arrayHelpers');
const { orderFeed, stripViewers } = require('../utils/feedOrder');
const { pushNotification } = require('../utils/notify');
const {
  getBusinessAccess,
  getUserBusinessAccess,
  hasPermission,
  businessForAccess,
} = require('../utils/businessAccess');
const {
  getBlockSets,
  getHiddenUserIds,
  isBlockedBetween,
} = require('../utils/blocks');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ---------- helpers ----------
function uploadBufferToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'auto', folder },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

function filterBlockedComments(posts, hiddenUserIds) {
  return posts.map((post) => {
    const result = typeof post.toObject === 'function' ? post.toObject() : { ...post };
    result.comments = (result.comments || [])
      .filter((comment) => !hiddenUserIds.has(String(comment.user?._id || comment.user)))
      .map((comment) => ({
        ...comment,
        replies: (comment.replies || []).filter(
          (reply) => !hiddenUserIds.has(String(reply.user?._id || reply.user))
        ),
      }));
    return result;
  });
}

// ============================================================
// FOLLOW
// ============================================================
exports.toggleFollow = async (req, res) => {
  try {
    const targetUserId = String(req.params.id || '');
    const currentUserId = String(req.userId || '');

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    if (targetUserId === currentUserId) {
      return res.status(400).json({ error: "You can't follow yourself" });
    }

    const [targetUser, currentUser] = await Promise.all([
      User.findById(targetUserId).select('_id blockedUsers isBlocked isDeactivated'),
      User.findById(currentUserId).select('_id following blockedUsers name'),
    ]);
    if (!targetUser || targetUser.isBlocked || targetUser.isDeactivated) {
      return res.status(404).json({ error: 'Target user not found' });
    }
    if (!currentUser) return res.status(401).json({ error: 'Your account not found' });
    if (
      includesId(targetUser.blockedUsers, currentUserId) ||
      includesId(currentUser.blockedUsers, targetUserId)
    ) {
      return res.status(403).json({ error: 'You cannot follow this user' });
    }

    const alreadyFollowing = includesId(currentUser.following, targetUserId);

    if (alreadyFollowing) {
      await Promise.all([
        User.updateOne({ _id: currentUserId }, { $pull: { following: targetUserId } }),
        User.updateOne({ _id: targetUserId }, { $pull: { followers: currentUserId } }),
      ]);
      return res.status(200).json({ success: true, isFollowing: false });
    }

    const followResult = await User.updateOne(
      { _id: currentUserId },
      { $addToSet: { following: targetUserId } }
    );
    if (followResult.matchedCount === 0) {
      return res.status(401).json({ error: 'Your account not found' });
    }

    if (followResult.modifiedCount === 0) {
      return res.status(200).json({ success: true, isFollowing: true });
    }

    await User.updateOne({ _id: targetUserId }, { $addToSet: { followers: currentUserId } });
    await pushNotification(targetUserId, {
      type: 'follow',
      sender: currentUserId,
      message: `${currentUser.name} started following you.`,
      targetType: 'profile',
      targetId: currentUserId,
    }, 'newFollowers');
    return res.status(200).json({ success: true, isFollowing: true });
  } catch (err) {
    console.error('toggleFollow error:', err);
    return res.status(500).json({
      error: err.message || 'Failed to toggle follow',
      stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
    });
  }
};

exports.getBlockedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate('blockedUsers', 'name profileImageUrl occupation')
      .select('blockedUsers');
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.status(200).json((user.blockedUsers || []).filter(Boolean));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.blockUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    if (String(targetUserId) === String(req.userId)) {
      return res.status(400).json({ error: "You can't block yourself" });
    }
    const target = await User.findById(targetUserId).select('_id');
    if (!target) return res.status(404).json({ error: 'User not found' });

    const result = await User.updateOne(
      { _id: req.userId },
      { $addToSet: { blockedUsers: target._id } }
    );
    if (!result.matchedCount) return res.status(404).json({ error: 'User not found' });

    await Promise.all([
      User.updateOne(
        { _id: req.userId },
        { $pull: { following: target._id, followers: target._id } }
      ),
      User.updateOne(
        { _id: target._id },
        { $pull: { following: req.userId, followers: req.userId } }
      ),
    ]);
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.unblockUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    const result = await User.updateOne(
      { _id: req.userId },
      { $pull: { blockedUsers: targetUserId } }
    );
    if (!result.matchedCount) return res.status(404).json({ error: 'User not found' });
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// GET PROFILE (with mutuals + relationship + posts)
// FIX: added posts (was missing → ProfileView was empty)
// ============================================================
exports.getUserProfile = async (req, res) => {
  try {
    const identifier = String(req.params.id || '');
    const currentUserId = req.userId ? String(req.userId) : null;
    const lookup = mongoose.Types.ObjectId.isValid(identifier)
      ? { _id: identifier }
      : { username: identifier.toLowerCase() };

    const targetUser = await User.findOne({
      ...lookup,
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
    })
      .select('-password -notifications -blockedUsers')
      .populate('followers', 'name username occupation profileImageUrl')
      .populate('following', 'name username occupation profileImageUrl');
    if (!targetUser) return res.status(404).json({ error: 'User not found' });
    const targetUserId = String(targetUser._id);

    const blockSets = await getBlockSets(currentUserId);
    if (
      currentUserId &&
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, targetUserId)
    ) {
      return res.status(404).json({ error: 'User not found' });
    }
    const hiddenUserIds = getHiddenUserIds(blockSets);

    if (!currentUserId) {
      const posts = await Post.find({ author: targetUserId, visibility: 'public' })
        .select('+viewers')
        .populate('author', 'name username occupation profileImageUrl plan')
        .populate('business', 'brandName legalName logoUrl')
        .populate('comments.user', 'name username profileImageUrl')
        .populate('comments.replies.user', 'name username profileImageUrl')
        .sort({ createdAt: -1 });

      return res.status(200).json({
        user: targetUser,
        canonicalUsername: targetUser.username || null,
        canonicalId: targetUserId,
        isFollowing: false,
        isFollower: false,
        isBlockedByMe: false,
        relationship: 'None',
        mutualFriends: [],
        posts: orderFeed(filterBlockedComments(posts, hiddenUserIds), null).map(stripViewers),
      });
    }

    const currentUser = await User.findById(currentUserId).select('following blockedUsers');
    if (!currentUser) return res.status(404).json({ error: 'Viewer not found' });

    const currentFollowingSet = new Set(
      (currentUser.following || []).map((id) => String(id))
    );
    const targetFollowerSet = new Set(
      (targetUser.followers || []).map((u) => String(u._id || u))
    );

    const isFollowing = currentFollowingSet.has(String(targetUserId));
    const isFollower = targetFollowerSet.has(currentUserId);

    let relationship = 'None';
    if (isFollowing && isFollower) relationship = 'Companion';
    else if (isFollowing) relationship = 'Following';
    else if (isFollower) relationship = 'Follower';

    const mutualFriends = (targetUser.followers || []).filter(
      (u) => currentFollowingSet.has(String(u._id)) && String(u._id) !== currentUserId
    );

    // FIX: return visibility-aware posts so ProfileView can render them
    const isOwner = String(targetUserId) === currentUserId;
    const postQuery = { author: targetUserId };
    if (!isOwner) postQuery.visibility = { $ne: 'private' };

    let posts = await Post.find(postQuery)
      .select('+viewers')
      .populate('author', 'name username occupation profileImageUrl plan')
      .populate('business', 'brandName legalName logoUrl')
      .populate('comments.user', 'name username profileImageUrl')
      .populate('comments.replies.user', 'name username profileImageUrl')
      .sort({ createdAt: -1 });

    if (!isOwner) {
      posts = posts.filter((p) => {
        if (p.visibility === 'public') return true;
        if (p.visibility === 'private') return false;
        if (p.visibility === 'companions') {
          return currentFollowingSet.has(String(p.author._id || p.author))
              && targetFollowerSet.has(currentUserId);
        }
        return true;
      });
    }

    return res.status(200).json({
      user: targetUser,
      canonicalUsername: targetUser.username || null,
      canonicalId: targetUserId,
      isFollowing,
      isFollower,
      isBlockedByMe: includesId(currentUser.blockedUsers, targetUserId),
      relationship,
      mutualFriends,
      posts: orderFeed(filterBlockedComments(posts, hiddenUserIds), currentUserId).map(stripViewers),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// SUGGESTIONS
// FIX: mutual count now actually works
// ============================================================
exports.getSuggestions = async (req, res) => {
  try {
    const currentUser = await User.findById(req.userId).select('following blockedUsers');
    if (!currentUser) return res.status(404).json({ error: 'User not found' });

    const followingSet = new Set(
      (currentUser.following || []).map((id) => String(id))
    );
    const excludedIds = [
      ...followingSet,
      ...(currentUser.blockedUsers || []).map(String),
      String(req.userId),
    ];

    const potentialUsers = await User.find({
      _id: { $nin: excludedIds },
      blockedUsers: { $ne: req.userId },
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
    })
      .select('name username occupation followers profileImageUrl')
      .limit(20);

    const suggestions = potentialUsers
      .map((u) => {
        const mutualCount = (u.followers || []).filter((f) =>
          followingSet.has(String(f))
        ).length;
        return { ...u.toObject(), mutualCount };
      })
      .sort((a, b) => b.mutualCount - a.mutualCount)
      .slice(0, 5);

    return res.status(200).json(suggestions);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// CREATE POST
// ============================================================
exports.createPost = async (req, res) => {
  try {
    const { content, visibility, asBusiness, mediaUrls: incomingMediaUrls } = req.body || {};
    const contentStr = typeof content === 'string' ? content.trim() : '';
    const mediaUrls = Array.isArray(incomingMediaUrls)
      ? incomingMediaUrls.filter((url) => typeof url === 'string' && url.trim()).map((url) => url.trim())
      : [];
    if (!contentStr && mediaUrls.length === 0) {
      return res.status(400).json({ error: 'A post needs either text or at least one image' });
    }
    if (mediaUrls.length > 5) {
      return res.status(400).json({ error: 'Maximum 5 images per post' });
    }
    const allowedVisibility = ['public', 'private', 'companions'];
    const finalVisibility = allowedVisibility.includes(visibility)
      ? visibility
      : 'public';

    let businessId = null;
    if (asBusiness === true || asBusiness === 'true') {
      const access = await getUserBusinessAccess(req.userId, req.body.businessId);
      if (!access) return res.status(403).json({ error: 'You do not have access to this business' });
      if (!hasPermission(access.permissions, 'posts')) {
        return res.status(403).json({ error: 'You do not have permission to manage business posts' });
      }
      businessId = access.business._id;
    }

    let mediaType = 'none';
    if (mediaUrls.length > 0) {
      for (const mediaUrl of mediaUrls) {
        let parsedUrl;
        try {
          parsedUrl = new URL(mediaUrl);
        } catch {
          return res.status(400).json({ error: 'Invalid media URL' });
        }
        const pathname = parsedUrl.pathname;
        if (
          parsedUrl.protocol !== 'https:' ||
          parsedUrl.hostname !== 'res.cloudinary.com' ||
          !pathname.includes('/nexora_posts/')
        ) {
          return res.status(400).json({ error: 'Media URL must be a Cloudinary post upload' });
        }
      }
      if (/\/video\/upload\//.test(mediaUrls[0])) mediaType = 'video';
      else if (/\/image\/upload\//.test(mediaUrls[0])) mediaType = 'image';
    }

    const post = await Post.create({
      author: req.userId,
      business: businessId,
      authorType: businessId ? 'business' : 'user',
      content: contentStr,
      mediaUrl: mediaUrls[0] || '',
      mediaUrls,
      mediaType,
      visibility: finalVisibility,
    });

    const populated = await Post.findById(post._id)
      .populate('author', 'name occupation profileImageUrl plan')
      .populate('business', 'brandName legalName logoUrl');
    return res.status(201).json(populated);
  } catch (err) {
    console.error('CREATE POST ERROR:', err);
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// PROMOTE JOB / EVENT / BUSINESS AS A POST
// ============================================================
exports.promoteToPost = async (req, res) => {
  try {
    const { type, refId, businessId } = req.body || {};
    if (!['job', 'event', 'business'].includes(type)) {
      return res.status(400).json({ error: 'Invalid promotion type' });
    }
    if (!mongoose.Types.ObjectId.isValid(refId)) {
      return res.status(400).json({ error: 'Invalid reference id' });
    }

    let doc;
    let content = '';
    let mediaUrl = '';
    let resolvedBusinessId = null;

    if (type === 'job') {
      doc = await Job.findById(refId);
      if (!doc) return res.status(404).json({ error: 'Job not found' });
      const access = await getBusinessAccess(req.userId, doc.business);
      if (!access || !hasPermission(access.permissions, 'jobs')) {
        return res.status(403).json({ error: 'You can only promote jobs you manage' });
      }
      resolvedBusinessId = doc.business;
      content = `🚀 ${doc.type}: ${doc.title}\n\n${doc.description}\n\n📍 ${doc.location} • ${doc.workType}`;
      mediaUrl = doc.postImageUrl || '';
    } else if (type === 'event') {
      doc = await Event.findById(refId);
      if (!doc) return res.status(404).json({ error: 'Event not found' });
      const access = await getBusinessAccess(req.userId, doc.business);
      if (!access || !hasPermission(access.permissions, 'events')) {
        return res.status(403).json({ error: 'You can only promote events you manage' });
      }
      resolvedBusinessId = doc.business;
      content = `🎉 ${doc.title}\n\n${doc.description}\n\n📅 ${doc.eventStart ? new Date(doc.eventStart).toLocaleDateString() : 'Date to be announced'} • ${doc.mode}`;
      mediaUrl = doc.bannerUrl || '';
    } else {
      if (!mongoose.Types.ObjectId.isValid(businessId)) {
        return res.status(400).json({ error: 'Invalid business id' });
      }
      const access = await getBusinessAccess(req.userId, businessId);
      if (!access || !hasPermission(access.permissions, 'posts')) {
        return res.status(403).json({ error: 'You can only promote businesses you manage' });
      }
      doc = access.business;
      resolvedBusinessId = doc._id;
      content = `🏢 ${doc.brandName || doc.legalName}\n\n${doc.description || ''}`;
      mediaUrl = doc.bannerUrl || doc.logoUrl || '';
    }

    const existing = await Post.findOne({
      author: req.userId,
      promoted: true,
      promotedType: type,
      promotedRef: refId,
    });
    if (existing) return res.status(200).json(existing);

    const post = await Post.create({
      author: req.userId,
      business: resolvedBusinessId,
      authorType: resolvedBusinessId ? 'business' : 'user',
      content,
      mediaUrl,
      mediaUrls: mediaUrl ? [mediaUrl] : [],
      mediaType: mediaUrl ? 'image' : 'none',
      visibility: 'public',
      promoted: true,
      promotedType: type,
      promotedRef: refId,
    });

    const populated = await Post.findById(post._id)
      .populate('author', 'name occupation profileImageUrl plan')
      .populate('business', 'brandName legalName logoUrl');
    return res.status(201).json(populated);
  } catch (err) {
    console.error('Promote post error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// GET POSTS (single definition — removes dead code)
// ============================================================
exports.getPosts = async (req, res) => {
  try {
    const { tab } = req.query;
    const userId = req.userId;
    if (tab === 'following' && !userId) return res.status(200).json([]);

    const blockSets = await getBlockSets(userId);
    const hiddenUserIds = getHiddenUserIds(blockSets);
    const hiddenObjectIds = [...hiddenUserIds].map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    if (tab === 'following') {
      const currentUser = await User.findById(userId).select('following');
      if (!currentUser) return res.status(404).json({ error: 'User not found' });

      const posts = await Post.find({
        author: { $in: currentUser.following, $nin: [...hiddenUserIds] },
        visibility: { $in: ['public', 'companions'] },
      })
        .select('+viewers')
        .populate('author', 'name occupation profileImageUrl plan')
        .populate('comments.user', 'name profileImageUrl')
        .populate('comments.replies.user', 'name profileImageUrl')
        .sort({ promoted: -1, createdAt: -1 })
        .limit(50);

      const visiblePosts = filterBlockedComments(posts, hiddenUserIds);
      return res.status(200).json(orderFeed(visiblePosts, userId).map(stripViewers));
    }

    if (tab === 'trending') {
      const posts = await Post.aggregate([
        { $match: { visibility: 'public', author: { $nin: hiddenObjectIds } } },
        {
          $addFields: {
            engagementScore: {
              $add: [
                { $size: { $ifNull: ['$likes', []] } },
                { $size: { $ifNull: ['$comments', []] } },
                { $ifNull: ['$shares', 0] },
                { $ifNull: ['$views', 0] },
              ],
            },
          },
        },
        { $sort: { engagementScore: -1, createdAt: -1 } },
        { $limit: 50 },
      ]);

      const populated = await Post.populate(posts, [
        { path: 'author', select: 'name occupation profileImageUrl plan' },
        { path: 'business', select: 'brandName legalName logoUrl' },
        { path: 'comments.user', select: 'name profileImageUrl' },
        { path: 'comments.replies.user', select: 'name profileImageUrl' },
      ]);
      const visiblePosts = filterBlockedComments(populated, hiddenUserIds);
      return res.status(200).json(orderFeed(visiblePosts, userId).map(stripViewers));
    }

    const posts = await Post.find({
      visibility: 'public',
      author: { $nin: [...hiddenUserIds] },
    })
      .select('+viewers')
      .populate('author', 'name occupation profileImageUrl plan')
      .populate('business', 'brandName legalName logoUrl')
      .populate('comments.user', 'name profileImageUrl')
      .populate('comments.replies.user', 'name profileImageUrl')
      .sort({ promoted: -1, createdAt: -1 })
      .limit(50);

    const visiblePosts = filterBlockedComments(posts, hiddenUserIds);
    return res.status(200).json(orderFeed(visiblePosts, userId).map(stripViewers));
  } catch (err) {
    console.error('Get posts error:', err);
    return res.status(500).json({ error: err.message });
  }
};

exports.getBusinessPosts = async (req, res) => {
  try {
    const bizId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(bizId)) {
      return res.status(400).json({ error: 'Invalid business id' });
    }
    const posts = await Post.find({ business: bizId, visibility: 'public' })
      .populate('author', 'name occupation profileImageUrl plan')
      .populate('business', 'brandName legalName logoUrl')
      .populate('comments.user', 'name profileImageUrl')
      .populate('comments.replies.user', 'name profileImageUrl')
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json(posts);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getPostById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post id' });
    }

    const post = await Post.findById(id)
      .populate('author', 'name occupation profileImageUrl plan')
      .populate('business', 'brandName legalName logoUrl')
      .populate('comments.user', 'name profileImageUrl')
      .populate('comments.replies.user', 'name profileImageUrl');
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const viewerId = String(req.userId);
    const authorReference = post.author?._id || post.author;
    if (!authorReference) return res.status(404).json({ error: 'Post not found' });
    const authorId = String(authorReference);
    const blockSets = await getBlockSets(req.userId);
    if (isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, authorId)) {
      return res.status(404).json({ error: 'Post not found' });
    }
    const hiddenUserIds = getHiddenUserIds(blockSets);
    if (post.visibility === 'private' && viewerId !== authorId) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.visibility === 'companions' && viewerId !== authorId) {
      if (!req.userId) return res.status(404).json({ error: 'Post not found' });
      const [viewer, author] = await Promise.all([
        User.findById(viewerId).select('following'),
        User.findById(authorId).select('followers'),
      ]);
      const followsAuthor = (viewer?.following || []).some(
        (userId) => String(userId) === authorId
      );
      const authorFollowsViewer = (author?.followers || []).some(
        (userId) => String(userId) === viewerId
      );
      if (!followsAuthor || !authorFollowsViewer) {
        return res.status(404).json({ error: 'Post not found' });
      }
    }

    return res.status(200).json(filterBlockedComments([post], hiddenUserIds)[0]);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// GET POSTS BY USER
// ============================================================
exports.getUserPosts = async (req, res) => {
  try {
    const identifier = String(req.params.id || '');
    const targetUser = mongoose.Types.ObjectId.isValid(identifier)
      ? await User.findById(identifier).select('_id username')
      : await User.findOne({ username: identifier.toLowerCase() }).select('_id username');
    if (!targetUser) return res.status(404).json({ error: 'User not found' });
    const targetUserId = String(targetUser._id);
    const viewerId = String(req.userId);
    const isOwner = targetUserId === viewerId;
    const blockSets = await getBlockSets(viewerId);
    if (
      !isOwner &&
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, targetUserId)
    ) {
      return res.status(404).json({ error: 'User not found' });
    }
    const hiddenUserIds = getHiddenUserIds(blockSets);

    const query = { author: targetUserId };
    if (!isOwner) query.visibility = { $ne: 'private' };

    const posts = await Post.find(query)
      .select('+viewers')
      .populate('author', 'name username occupation profileImageUrl plan')
      .populate('business', 'brandName legalName logoUrl')
      .populate('comments.user', 'name username profileImageUrl')
      .populate('comments.replies.user', 'name username profileImageUrl')
      .sort({ createdAt: -1 });

    if (isOwner) {
      const visiblePosts = filterBlockedComments(posts, hiddenUserIds);
      return res.status(200).json(orderFeed(visiblePosts, viewerId).map(stripViewers));
    }

    const [viewer, author] = await Promise.all([
      User.findById(viewerId).select('following'),
      User.findById(targetUserId).select('followers'),
    ]);
    const viewerFollowingSet = new Set((viewer?.following || []).map(String));
    const authorFollowerSet = new Set((author?.followers || []).map(String));

    const filtered = posts.filter((p) => {
      if (p.visibility === 'public') return true;
      if (p.visibility === 'private') return false;
      if (p.visibility === 'companions') {
        return viewerFollowingSet.has(String(p.author._id || p.author))
            && authorFollowerSet.has(viewerId);
      }
      return true;
    });

    const visiblePosts = filterBlockedComments(filtered, hiddenUserIds);
    return res.status(200).json(orderFeed(visiblePosts, viewerId).map(stripViewers));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// UPDATE POST VISIBILITY
// ============================================================
exports.updatePostVisibility = async (req, res) => {
  try {
    const { id } = req.params;
    const { visibility } = req.body;
    const allowed = ['public', 'private', 'companions'];
    if (!allowed.includes(visibility)) {
      return res.status(400).json({ error: 'Invalid visibility value' });
    }

    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.business) {
      const access = await getBusinessAccess(req.userId, post.business);
      if (!access || !hasPermission(access.permissions, 'posts')) {
        return res.status(403).json({ error: 'You do not have permission to manage this business post' });
      }
    } else if (String(post.author) !== String(req.userId)) {
      return res.status(403).json({ error: 'You can only change your own posts' });
    }

    post.visibility = visibility;
    await post.save();
    return res.status(200).json({ success: true, visibility: post.visibility });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// NOTIFICATIONS
// ============================================================
exports.getNotifications = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate('notifications.sender', 'name username profileImageUrl')
      .select('notifications');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const blockSets = await getBlockSets(req.userId);
    const hiddenUserIds = getHiddenUserIds(blockSets);
    const visibleNotifications = user.notifications.filter(
      (notification) =>
        !notification.sender || !hiddenUserIds.has(String(notification.sender._id || notification.sender))
    );
    const sorted = [...visibleNotifications].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const newNotifications = sorted.filter(
      (notification) =>
        !notification.isRead || new Date(notification.createdAt).getTime() > dayAgo
    );
    const oldNotifications = sorted.filter(
      (notification) =>
        notification.isRead && new Date(notification.createdAt).getTime() <= dayAgo
    );

    return res.status(200).json({
      all: sorted,
      newNotifications,
      oldNotifications,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.markNotificationsRead = async (req, res) => {
  try {
    await User.updateOne(
      { _id: req.userId },
      { $set: { 'notifications.$[].isRead': true } }
    );
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const settings = req.body?.settings;
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      return res.status(400).json({ error: 'settings object required' });
    }

    const updates = {};
    const notificationKeys = new Set([
      'suggestions', 'likes', 'comments', 'shares', 'newFollowers', 'events',
    ]);
    const allowedKeys = new Set(['notifications', 'privacy', 'display']);
    if (Object.keys(settings).some((key) => !allowedKeys.has(key))) {
      return res.status(400).json({ error: 'Unsupported settings category' });
    }

    if (settings.notifications !== undefined) {
      if (!settings.notifications || typeof settings.notifications !== 'object' || Array.isArray(settings.notifications)) {
        return res.status(400).json({ error: 'notifications must be an object' });
      }
      for (const [key, value] of Object.entries(settings.notifications)) {
        if (!notificationKeys.has(key) || typeof value !== 'boolean') {
          return res.status(400).json({ error: `Invalid notification preference: ${key}` });
        }
        updates[`settings.notifications.${key}`] = value;
      }
    }

    if (settings.privacy !== undefined) {
      const { whoCanMessage } = settings.privacy || {};
      if (
        !settings.privacy ||
        typeof settings.privacy !== 'object' ||
        Array.isArray(settings.privacy) ||
        Object.keys(settings.privacy).some((key) => key !== 'whoCanMessage') ||
        !['everyone', 'followers', 'nobody'].includes(whoCanMessage)
      ) {
        return res.status(400).json({ error: 'Invalid privacy settings' });
      }
      updates['settings.privacy.whoCanMessage'] = whoCanMessage;
    }

    if (settings.display !== undefined) {
      const { theme } = settings.display || {};
      if (
        !settings.display ||
        typeof settings.display !== 'object' ||
        Array.isArray(settings.display) ||
        Object.keys(settings.display).some((key) => key !== 'theme') ||
        !['light', 'dark', 'system'].includes(theme)
      ) {
        return res.status(400).json({ error: 'Invalid display settings' });
      }
      updates['settings.display.theme'] = theme;
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ error: 'No settings to update' });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.status(200).json({ success: true, settings: user.settings });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// ENGAGEMENT
// ============================================================
exports.incrementView = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).select('author');
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const blockSets = await getBlockSets(req.userId);
    if (isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, post.author)) {
      return res.status(404).json({ error: 'Post not found' });
    }
    await Post.updateOne({ _id: post._id }, { $inc: { views: 1 } });
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.markPostSeen = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post id' });
    }

    const existingPost = await Post.findById(id).select('author');
    if (!existingPost) return res.status(404).json({ error: 'Post not found' });
    const blockSets = await getBlockSets(req.userId);
    if (
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, existingPost.author)
    ) {
      return res.status(404).json({ error: 'Post not found' });
    }
    const post = await Post.findByIdAndUpdate(
      id,
      { $addToSet: { viewers: req.userId } },
      { new: false }
    ).select('_id');
    if (!post) return res.status(404).json({ error: 'Post not found' });

    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getPostLikers = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid post id' });
    }
    const post = await Post.findById(req.params.id)
      .populate('likes', 'name username profileImageUrl occupation')
      .populate('author', 'name profileImageUrl')
      .select('author likes');
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const blockSets = await getBlockSets(req.userId);
    if (
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, post.author?._id || post.author)
    ) {
      return res.status(404).json({ error: 'Post not found' });
    }
    const hiddenUserIds = getHiddenUserIds(blockSets);
    return res.json(
      (post.likes || []).filter(
        (liker) => liker && !hiddenUserIds.has(String(liker._id))
      )
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getTrendingCompanies = async (req, res) => {
  try {
    const companies = await Business.aggregate([
      { $match: { status: { $in: ['Verified', 'Pending'] } } },
      { $addFields: { followerCount: { $size: { $ifNull: ['$followers', []] } } } },
      { $sort: { followerCount: -1, createdAt: -1 } },
      { $limit: 12 },
      {
        $project: {
          brandName: 1,
          legalName: 1,
          logoUrl: 1,
          businessCategory: 1,
          description: 1,
          followerCount: 1,
        },
      },
    ]);
    res.json(companies);
  } catch (err) {
    console.error('getTrendingCompanies error:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.getUpcomingEvents = async (req, res) => {
  try {
    const events = await Event.find({ status: 'Published' })
      .populate('business', 'brandName logoUrl')
      .sort({ eventStart: 1 })
      .limit(10)
      .lean();
    res.json(events);
  } catch (err) {
    console.error('getUpcomingEvents error:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const blockSets = await getBlockSets(req.userId);
    if (isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, post.author)) {
      return res.status(403).json({ error: 'You cannot interact with this post' });
    }

    // FIX: reliable toggle
    const isLiked = includesId(post.likes, req.userId);
    post.likes = isLiked
      ? removeId(post.likes, req.userId)
      : [...post.likes, req.userId];

    if (!isLiked && String(post.author) !== String(req.userId)) {
      const currentUser = await User.findById(req.userId).select('name');
      await pushNotification(post.author, {
        type: 'like',
        sender: req.userId,
        message: `${currentUser.name} liked your post.`,
        targetType: 'post',
        targetId: post._id,
      }, 'likes');
    }

    await post.save();
    return res
      .status(200)
      .json({ isLiked: !isLiked, likesCount: post.likes.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Comment text is required' });
    }
    if (text.trim().length > 1000) {
      return res.status(400).json({ error: 'Comment text cannot exceed 1000 characters' });
    }
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const blockSets = await getBlockSets(req.userId);
    if (isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, post.author)) {
      return res.status(403).json({ error: 'You cannot interact with this post' });
    }

    post.comments.push({ user: req.userId, text: text.trim(), likes: [], replies: [] });
    await post.save();

    const populated = await Post.findById(post._id).populate(
      'comments.user',
      'name profileImageUrl'
    ).populate('comments.replies.user', 'name profileImageUrl');
    const addedComment = populated.comments[populated.comments.length - 1];

    if (String(post.author) !== String(req.userId)) {
      const currentUser = await User.findById(req.userId).select('name');
      await pushNotification(post.author, {
        type: 'comment',
        sender: req.userId,
        message: `${currentUser.name} commented on your post.`,
        targetType: 'post',
        targetId: post._id,
        commentId: addedComment._id,
      }, 'comments');
    }

    return res
      .status(201)
      .json({ comment: addedComment, commentsCount: post.comments.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.toggleCommentLike = async (req, res) => {
  try {
    const { id: postId, commentId } = req.params;
    if (
      !mongoose.Types.ObjectId.isValid(postId) ||
      !mongoose.Types.ObjectId.isValid(commentId)
    ) {
      return res.status(400).json({ error: 'Invalid post or comment id' });
    }

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    const blockSets = await getBlockSets(req.userId);
    if (
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, post.author) ||
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, comment.user)
    ) {
      return res.status(403).json({ error: 'You cannot interact with this comment' });
    }

    const isLiked = comment.likes.some(
      (userId) => String(userId) === String(req.userId)
    );
    if (isLiked) comment.likes.pull(req.userId);
    else comment.likes.addToSet(req.userId);
    await post.save();

    let notificationError;
    if (!isLiked && String(comment.user) !== String(req.userId)) {
      try {
        const actor = await User.findById(req.userId).select('name');
        if (!actor) throw new Error('Acting user not found');
        await pushNotification(comment.user, {
          type: 'like',
          sender: req.userId,
          message: `${actor.name} liked your comment: "${comment.text.slice(0, 100)}"`,
          targetType: 'post',
          targetId: post._id,
          commentId: comment._id,
        }, 'likes');
      } catch (error) {
        console.error('Comment like saved, but notification failed:', error);
        notificationError = 'The like was saved, but its notification could not be delivered.';
      }
    }

    return res.status(200).json({
      isLiked: !isLiked,
      likes: comment.likes.map(String),
      likesCount: comment.likes.length,
      ...(notificationError ? { notificationError } : {}),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.replyToComment = async (req, res) => {
  try {
    const { id: postId, commentId } = req.params;
    const text = req.body?.text;
    if (
      !mongoose.Types.ObjectId.isValid(postId) ||
      !mongoose.Types.ObjectId.isValid(commentId)
    ) {
      return res.status(400).json({ error: 'Invalid post or comment id' });
    }
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Reply text is required' });
    }
    if (text.trim().length > 1000) {
      return res.status(400).json({ error: 'Reply cannot exceed 1000 characters' });
    }

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    const blockSets = await getBlockSets(req.userId);
    if (
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, post.author) ||
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, comment.user)
    ) {
      return res.status(403).json({ error: 'You cannot interact with this comment' });
    }

    comment.replies.push({ user: req.userId, text: text.trim() });
    const replyId = comment.replies[comment.replies.length - 1]._id;
    await post.save();

    let notificationError;
    if (String(comment.user) !== String(req.userId)) {
      try {
        const actor = await User.findById(req.userId).select('name');
        if (!actor) throw new Error('Acting user not found');
        await pushNotification(comment.user, {
          type: 'comment',
          sender: req.userId,
          message: `${actor.name} replied to your comment: "${text.trim().slice(0, 100)}"`,
          targetType: 'post',
          targetId: post._id,
          commentId: comment._id,
          replyId,
        }, 'comments');
      } catch (error) {
        console.error('Comment reply saved, but notification failed:', error);
        notificationError = 'The reply was saved, but its notification could not be delivered.';
      }
    }

    await post.populate('comments.replies.user', 'name profileImageUrl');
    const updatedComment = post.comments.id(commentId);
    const reply = updatedComment.replies[updatedComment.replies.length - 1];
    return res.status(201).json({
      reply,
      ...(notificationError ? { notificationError } : {}),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const { id: postId, commentId } = req.params;
    if (
      !mongoose.Types.ObjectId.isValid(postId) ||
      !mongoose.Types.ObjectId.isValid(commentId)
    ) {
      return res.status(400).json({ error: 'Invalid post or comment id' });
    }

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    const isCommentAuthor = String(comment.user) === String(req.userId);
    const isPostAuthor = String(post.author) === String(req.userId);
    if (!isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ error: 'You cannot delete this comment' });
    }

    post.comments.pull(commentId);
    await post.save();
    return res.status(200).json({ success: true, commentId });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.deleteCommentReply = async (req, res) => {
  try {
    const { id: postId, commentId, replyId } = req.params;
    if (
      !mongoose.Types.ObjectId.isValid(postId) ||
      !mongoose.Types.ObjectId.isValid(commentId) ||
      !mongoose.Types.ObjectId.isValid(replyId)
    ) {
      return res.status(400).json({ error: 'Invalid post, comment, or reply id' });
    }

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    const reply = comment.replies.id(replyId);
    if (!reply) return res.status(404).json({ error: 'Reply not found' });

    const isReplyAuthor = String(reply.user) === String(req.userId);
    const isCommentAuthor = String(comment.user) === String(req.userId);
    const isPostAuthor = String(post.author) === String(req.userId);
    if (!isReplyAuthor && !isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ error: 'You cannot delete this reply' });
    }

    comment.replies.pull(replyId);
    await post.save();
    return res.status(200).json({ success: true, replyId });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.sharePost = async (req, res) => {
  try {
    const existingPost = await Post.findById(req.params.id);
    if (!existingPost) return res.status(404).json({ error: 'Post not found' });
    const blockSets = await getBlockSets(req.userId);
    if (isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, existingPost.author)) {
      return res.status(403).json({ error: 'You cannot interact with this post' });
    }
    const post = await Post.findByIdAndUpdate(
      existingPost._id,
      { $inc: { shares: 1 } },
      { new: true }
    );
    if (!post) return res.status(404).json({ error: 'Post not found' });

    if (String(post.author) !== String(req.userId)) {
      const currentUser = await User.findById(req.userId).select('name');
      await pushNotification(post.author, {
        type: 'share',
        sender: req.userId,
        message: `${currentUser.name} shared your post.`,
        targetType: 'post',
        targetId: post._id,
      }, 'shares');
    }

    return res.status(200).json({ sharesCount: post.shares });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.toggleSave = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const blockSets = await getBlockSets(req.userId);
    if (isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, post.author)) {
      return res.status(403).json({ error: 'You cannot interact with this post' });
    }

    const isSaved = includesId(post.saves, req.userId);
    post.saves = isSaved
      ? removeId(post.saves, req.userId)
      : [...post.saves, req.userId];

    await post.save();
    return res.status(200).json({ isSaved: !isSaved });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// JOBS
// ============================================================
exports.getAllJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ status: 'Open' })
      .populate({ path: 'business', select: 'brandName legalName logoUrl status' })
      .populate('postedBy', 'name profileImageUrl plan')
      .populate('comments.user', 'name profileImageUrl')
      .sort({ createdAt: -1 });
    return res.status(200).json(jobs);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getJobDetails = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate(
        'business',
        'brandName legalName logoUrl description website fullAddress companyEmail contactNumber status'
      )
      .populate('postedBy', 'name profileImageUrl plan')
      .populate('comments.user', 'name profileImageUrl');
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const relatedJobs = await Job.find({
      _id: { $ne: job._id },
      status: 'Open',
      $or: [
        { category: job.category },
        ...(job.business ? [{ business: job.business._id }] : []),
        ...(job.postedBy ? [{ postedBy: job.postedBy._id || job.postedBy }] : []),
      ],
    })
      .populate('business', 'brandName legalName logoUrl')
      .populate('postedBy', 'name profileImageUrl plan')
      .limit(3);

    return res.status(200).json({ job, relatedJobs });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getMyJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.userId })
      .sort({ createdAt: -1 })
      .lean();
    return res.json(jobs);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.toggleJobLike = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const isLiked = includesId(job.likes, req.userId);
    job.likes = isLiked
      ? removeId(job.likes, req.userId)
      : [...job.likes, req.userId];

    await job.save();
    return res
      .status(200)
      .json({ isLiked: !isLiked, likesCount: job.likes.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.toggleJobSave = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const isSaved = includesId(job.saves, req.userId);
    job.saves = isSaved
      ? removeId(job.saves, req.userId)
      : [...job.saves, req.userId];

    await job.save();
    return res.status(200).json({ isSaved: !isSaved });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.addJobComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Comment text required' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    job.comments.push({ user: req.userId, text: text.trim() });
    await job.save();

    const populated = await Job.findById(job._id).populate(
      'comments.user',
      'name profileImageUrl'
    );
    const added = populated.comments[populated.comments.length - 1];

    return res
      .status(201)
      .json({ comment: added, commentsCount: job.comments.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.shareJob = async (req, res) => {
  try {
    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { $inc: { shares: 1 } },
      { new: true }
    );
    if (!job) return res.status(404).json({ error: 'Job not found' });
    return res.status(200).json({ sharesCount: job.shares });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// STORIES
// ============================================================
exports.createStoryUploadSignature = async (req, res) => {
  try {
    const rawBody = req.body && typeof req.body === 'object' ? req.body : {};
    console.log('[signature] request', {
      contentType: req.headers['content-type'],
      body: rawBody,
    });
    const rawMediaType = rawBody.mediaType || rawBody.resourceType || rawBody.resource_type;
    const normalizedRawMediaType = rawMediaType === 'photo' ? 'image' : rawMediaType;
    const mediaType = ['image', 'video', 'raw'].includes(normalizedRawMediaType)
      ? normalizedRawMediaType
      : 'image';
    const folder = typeof (rawBody.folder || rawBody.folderName) === 'string' && (rawBody.folder || rawBody.folderName).trim()
      ? (rawBody.folder || rawBody.folderName).trim()
      : 'nexora_stories';
    const allowedMediaTypes = {
      nexora_stories: ['image', 'video'],
      nexora_events: ['image'],
      nexora_event_docs: ['raw'],
      nexora_posts: ['image', 'video'],
      nexora_portfolio: ['image', 'raw'],
    };
    if (!Object.prototype.hasOwnProperty.call(allowedMediaTypes, folder) || !allowedMediaTypes[folder].includes(mediaType)) {
      return res.status(400).json({
        error: 'Invalid upload folder or media type',
        received: { folder, mediaType: rawMediaType },
      });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { folder, timestamp },
      process.env.CLOUDINARY_API_SECRET
    );

    return res.status(200).json({
      apiKey: process.env.CLOUDINARY_API_KEY,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      folder,
      signature,
      timestamp,
    });
  } catch (err) {
    console.error('createStoryUploadSignature error:', err);
    return res.status(500).json({ error: 'Could not authorize story upload' });
  }
};

exports.createStory = async (req, res) => {
  try {
    const { mediaUrl, mediaType, visibility } = req.body || {};
    if (!['image', 'video'].includes(mediaType)) {
      return res.status(400).json({ error: 'Media type must be image or video' });
    }

    let parsedMediaUrl;
    try {
      parsedMediaUrl = new URL(mediaUrl);
    } catch {
      return res.status(400).json({ error: 'A valid media URL is required' });
    }
    const uploadPath = `/${process.env.CLOUDINARY_CLOUD_NAME}/${mediaType}/upload/`;
    const uploadPathIndex = parsedMediaUrl.pathname.indexOf(uploadPath);
    const uploadedAssetPath = uploadPathIndex === 0
      ? parsedMediaUrl.pathname.slice(uploadPath.length)
      : '';
    const assetPathParts = uploadedAssetPath.split('/').filter(Boolean);
    const hasStoryFolder = assetPathParts.includes('nexora_stories');
    if (
      parsedMediaUrl.protocol !== 'https:' ||
      parsedMediaUrl.hostname !== 'res.cloudinary.com' ||
      !hasStoryFolder ||
      assetPathParts.at(-1) === 'nexora_stories'
    ) {
      return res.status(400).json({ error: 'Media URL must be a Cloudinary story upload' });
    }

    const story = await Story.create({
      author: req.userId,
      mediaUrl: parsedMediaUrl.toString(),
      mediaType,
      visibility: visibility === 'friends' ? 'friends' : 'public',
    });
    return res.status(201).json(story);
  } catch (err) {
    console.error('createStory error:', err);
    return res.status(500).json({ error: err.message || 'Story upload failed' });
  }
};

exports.getStories = async (req, res) => {
  try {
    const blockSets = await getBlockSets(req.userId);
    const hiddenUserIds = getHiddenUserIds(blockSets);
    const me = await User.findById(req.userId).select('following followers');
    const iFollow = new Set((me?.following || []).map((id) => String(id)));
    const followsMe = new Set((me?.followers || []).map((id) => String(id)));
    const stories = await Story.find({ author: { $nin: [...hiddenUserIds] } })
      .populate('author', 'name profileImageUrl')
      .sort({ createdAt: -1 });
    const currentUserId = String(req.userId);
    const byAuthor = new Map();

    for (const story of stories) {
      const authorId = String(story.author?._id || '');
      if (!authorId || byAuthor.has(authorId)) continue;
      if (story.visibility === 'friends' && authorId !== currentUserId) {
        const isMutual = iFollow.has(authorId) && followsMe.has(authorId);
        if (!isMutual) continue;
      }

      byAuthor.set(authorId, {
        authorId,
        author: story.author,
        latestStoryId: story._id,
        latestMediaUrl: story.mediaUrl,
        latestMediaType: story.mediaType,
        seen: (story.viewers || []).some(
          (viewerId) => String(viewerId) === currentUserId
        ),
        createdAt: story.createdAt,
        visibility: story.visibility || 'public',
      });
    }

    return res.status(200).json(Array.from(byAuthor.values()));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getStoryById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid story id' });
    }

    const story = await Story.findById(id).populate(
      'author',
      'name profileImageUrl'
    );
    if (!story) return res.status(404).json({ error: 'Story not found' });
    const blockSets = await getBlockSets(req.userId);
    if (
      isBlockedBetween(
        blockSets.blockedByMe,
        blockSets.blockedMe,
        story.author?._id || story.author
      )
    ) {
      return res.status(404).json({ error: 'Story not found' });
    }
    if (
      String(story.author?._id || story.author) !== String(req.userId) &&
      story.visibility === 'friends'
    ) {
      const me = await User.findById(req.userId).select('following followers');
      const iFollow = (me?.following || []).some((id) => String(id) === String(story.author?._id || story.author));
      const followsMe = (me?.followers || []).some((id) => String(id) === String(story.author?._id || story.author));
      if (!(iFollow && followsMe)) {
        return res.status(404).json({ error: 'Story not found' });
      }
    }

    const storyData = story.toObject();
    delete storyData.viewers;

    return res.status(200).json({
      ...storyData,
      seenByMe: (story.viewers || []).some(
        (viewerId) => String(viewerId) === String(req.userId)
      ),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getStoriesByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }
    const blockSets = await getBlockSets(req.userId);
    if (
      isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, userId)
    ) {
      return res.status(404).json({ error: 'Stories not found' });
    }

    let visibilityFilter = {};
    if (String(userId) !== String(req.userId)) {
      const me = await User.findById(req.userId).select('following followers');
      const iFollow = (me?.following || []).some((id) => String(id) === String(userId));
      const followsMe = (me?.followers || []).some((id) => String(id) === String(userId));
      if (!(iFollow && followsMe)) visibilityFilter = { visibility: 'public' };
    }

    const stories = await Story.find({
      author: userId,
      ...visibilityFilter,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    })
      .select('-viewers')
      .populate('author', 'name profileImageUrl')
      .sort({ createdAt: -1 });
    return res.status(200).json(stories);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// BUSINESS
// ============================================================
exports.getBusinesses = async (req, res) => {
  try {
    const filter = { status: 'Verified' };
    if (req.query.q) {
      const escaped = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { brandName: { $regex: escaped, $options: 'i' } },
        { legalName: { $regex: escaped, $options: 'i' } },
      ];
    }
    const businesses = await Business.find(filter)
      .select('brandName legalName logoUrl businessCategory fullAddress followers')
      .limit(50);
    res.json(businesses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBusinessProfile = async (req, res) => {
  try {
    const business = await Business.findById(req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });

    const events = await Event.find({
      business: business._id,
      status: 'Published',
    })
      .sort({ eventStart: 1 })
      .limit(50)
      .lean();

    const publicBusiness = business.toObject();
    delete publicBusiness.managers;

    res.json({
      business: {
        ...publicBusiness,
        isFollowing: req.userId
          ? (business.followers || []).some((id) => String(id) === String(req.userId))
          : false,
      },
      events,
      isFollowing: req.userId
        ? (business.followers || []).some((id) => String(id) === String(req.userId))
        : false,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBusinessJobs = async (req, res) => {
  try {
    const bizId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(bizId)) {
      return res.status(400).json({ error: 'Invalid business id' });
    }
    const jobs = await Job.find({ business: bizId, status: 'Open' })
      .populate('business', 'brandName legalName logoUrl')
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json(jobs);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.toggleBusinessFollow = async (req, res) => {
  try {
    const business = await Business.findById(req.params.id);
    if (!business) return res.status(404).json({ error: 'Business not found' });
    const isFollowing = (business.followers || []).some((id) => String(id) === String(req.userId));
    if (isFollowing) {
      business.followers = business.followers.filter((id) => String(id) !== String(req.userId));
    } else {
      business.followers.push(req.userId);
    }
    await business.save();
    res.json({ success: true, isFollowing: !isFollowing });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMyBusiness = async (req, res) => {
  try {
    let business = await Business.findOne({ owner: req.userId });
    let role = 'owner';
    let permissions = ['full'];

    if (!business) {
      business = await Business.findOne({ 'managers.user': req.userId });
      if (business) {
        const manager = (business.managers || []).find(
          (entry) => String(entry.user) === String(req.userId)
        );
        role = 'manager';
        permissions = manager?.permissions || [];
      }
    }

    if (!business) return res.status(200).json({ hasBusiness: false });
    return res.status(200).json({
      hasBusiness: true,
      business: role === 'owner'
        ? business
        : businessForAccess({ business, role, permissions }),
      role,
      permissions,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// FIX: whitelist fields to prevent injection of status/owner/etc.
const ALLOWED_BUSINESS_FIELDS = [
  'accountType', 'countryOfRegistration', 'userRole',
  'legalName', 'brandName', 'registrationNumber', 'registrationDate',
  'panNumber', 'isVatRegistered', 'vatNumber', 'companyEmail',
  'contactNumber', 'website', 'logoUrl', 'bannerUrl', 'establishmentYear',
  'businessCategory', 'businessSubcategory', 'industrySector',
  'description', 'employeeCount', 'companySize', 'productsServices',
  'operatingAreas',
  'country', 'province', 'district', 'municipality', 'wardNumber',
  'tole', 'buildingNumber', 'fullAddress', 'googleMapsLocation',
  'repFullName', 'repJobTitle', 'repMobile', 'repEmail',
  'repRelationship', 'idDocType', 'idDocNumber', 'idDocUrl',
  'isAuthorized', 'authLetterUrl', 'documents',
  'services', 'hiringStatus', 'lookingForRoles',
];

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

exports.registerBusiness = async (req, res) => {
  try {
    const userId = req.userId;
    const data = pick(req.body, ALLOWED_BUSINESS_FIELDS);

    const existing = await Business.findOne({ owner: userId });
    let business;
    if (existing) {
      business = await Business.findOneAndUpdate(
        { owner: userId },
        { $set: { ...data, isSubmitted: true, status: 'Pending' } },
        { new: true }
      );
    } else {
      const appId = `NEX-${Math.floor(10000000 + Math.random() * 90000000)}`;
      business = await Business.create({
        ...data,
        owner: userId,
        applicationId: appId,
        isSubmitted: true,
        status: 'Pending',
      });
    }
    return res.status(201).json({ success: true, business });
  } catch (err) {
    console.error('Business reg error:', err);
    return res.status(500).json({ error: err.message });
  }
};

exports.uploadBusinessDoc = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file provided' });
    const result = await uploadBufferToCloudinary(req.file.buffer, 'nexora_profiles');
    return res.status(200).json({ url: result.secure_url });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Upload failed' });
  }
};

exports.updateBusinessBanner = async (req, res) => {
  try {
    const { bannerUrl } = req.body || {};
    if (typeof bannerUrl !== 'string' || !bannerUrl.trim()) {
      return res.status(400).json({ error: 'bannerUrl is required' });
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(bannerUrl);
    } catch {
      return res.status(400).json({ error: 'bannerUrl must be a valid URL' });
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: 'bannerUrl must use http or https' });
    }

    const business = await Business.findOneAndUpdate(
      { owner: req.userId },
      { $set: { bannerUrl: parsedUrl.toString() } },
      { new: true }
    );
    if (!business) return res.status(404).json({ error: 'Business not found' });
    return res.json({ success: true, business });
  } catch (err) {
    console.error('Business banner update error:', err);
    return res.status(500).json({ error: 'Failed to update business banner' });
  }
};

// ============================================================
// NETWORK
// ============================================================
exports.getNetwork = async (req, res) => {
  try {
    const currentUser = await User.findById(req.userId)
      .populate('followers', 'name occupation profileImageUrl plan')
      .populate('following', 'name occupation profileImageUrl plan');
    if (!currentUser) return res.status(404).json({ error: 'User not found' });

    const followerIds = new Set(currentUser.followers.map((u) => String(u._id)));
    const companions = currentUser.following.filter((u) =>
      followerIds.has(String(u._id))
    );

    const followingIdSet = new Set(currentUser.following.map((u) => String(u._id)));
    const excludedIds = [
      ...followingIdSet,
      ...(currentUser.blockedUsers || []).map((user) => String(user._id || user)),
      String(req.userId),
    ];

    const potential = await User.find({
      _id: { $nin: excludedIds },
      blockedUsers: { $ne: req.userId },
      isBlocked: { $ne: true },
      isDeactivated: { $ne: true },
    })
      .select('name occupation followers profileImageUrl plan')
      .limit(10);

    const suggestions = potential
      .map((u) => {
        const mutualCount = (u.followers || []).filter((f) =>
          followingIdSet.has(String(f))
        ).length;
        return { ...u.toObject(), mutualCount };
      })
      .sort((a, b) => b.mutualCount - a.mutualCount);

    return res.status(200).json({
      followers: currentUser.followers,
      following: currentUser.following,
      companions,
      suggestions,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// APPLICATIONS
// ============================================================
exports.getMyApplications = async (req, res) => {
  try {
    const apps = await Application.find({ applicant: req.userId })
      .populate({
        path: 'job',
        select: 'title type location workType salary stipend status createdAt business',
        populate: {
          path: 'business',
          select: 'brandName legalName logoUrl district',
        },
      })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json(apps.filter((a) => a.job));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.getMySavedPosts = async (req, res) => {
  try {
    const blockSets = await getBlockSets(req.userId);
    const hiddenUserIds = getHiddenUserIds(blockSets);
    const posts = await Post.find({
      saves: req.userId,
      author: { $nin: [...hiddenUserIds] },
    })
      .select('+viewers')
      .populate('author', 'name occupation profileImageUrl plan')
      .populate('business', 'brandName legalName logoUrl')
      .populate('comments.user', 'name profileImageUrl')
      .populate('comments.replies.user', 'name profileImageUrl')
      .sort({ createdAt: -1 })
      .lean();
    const visiblePosts = filterBlockedComments(posts, hiddenUserIds);
    return res.status(200).json(orderFeed(visiblePosts, req.userId).map(stripViewers));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// JOB APPLICATION SUBMIT (with Open check)
// ============================================================
exports.submitApplication = async (req, res) => {
  try {
    const { jobId } = req.params;
    const userId = req.userId;
    const data = req.body;

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (job.status !== 'Open') {
      return res.status(400).json({ error: 'This job is no longer accepting applications' });
    }

    const existing = await Application.findOne({ job: jobId, applicant: userId });
    if (existing) {
      return res.status(400).json({ error: 'You have already applied for this job.' });
    }

    const application = await Application.create({
      ...data,
      job: jobId,
      applicant: userId,
      business: job.business,
    });

    return res.status(201).json({ success: true, application });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};





// ============================================================
// EDIT POST (content + optional visibility)
// ============================================================
exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, visibility } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post id' });
    }

    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    if (post.business) {
      const access = await getBusinessAccess(req.userId, post.business);
      if (!access || !hasPermission(access.permissions, 'posts')) {
        return res.status(403).json({ error: 'You do not have permission to manage this business post' });
      }
    } else if (String(post.author) !== String(req.userId)) {
      return res.status(403).json({ error: 'You can only edit your own posts' });
    }

    if (content !== undefined) {
      if (typeof content !== 'string' || !content.trim()) {
        return res.status(400).json({ error: 'Post content cannot be empty' });
      }
      post.content = content.trim();
    }

    if (visibility !== undefined) {
      const allowed = ['public', 'private', 'companions'];
      if (!allowed.includes(visibility)) {
        return res.status(400).json({ error: 'Invalid visibility value' });
      }
      post.visibility = visibility;
    }

    await post.save();

    const populated = await Post.findById(post._id)
      .populate('author', 'name occupation profileImageUrl plan')
      .populate('comments.user', 'name profileImageUrl')
      .populate('comments.replies.user', 'name profileImageUrl');

    return res.status(200).json(populated);
  } catch (err) {
    console.error('updatePost error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// ============================================================
// DELETE POST (and its media from Cloudinary)
// ============================================================
exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post id' });
    }

    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    if (post.business) {
      const access = await getBusinessAccess(req.userId, post.business);
      if (!access || !hasPermission(access.permissions, 'posts')) {
        return res.status(403).json({ error: 'You do not have permission to manage this business post' });
      }
    } else if (String(post.author) !== String(req.userId)) {
      return res.status(403).json({ error: 'You can only delete your own posts' });
    }

    // Try to clean up Cloudinary media (best-effort, don't fail the request)
    const mediaUrls = Array.isArray(post.mediaUrls) && post.mediaUrls.length
      ? post.mediaUrls
      : (post.mediaUrl ? [post.mediaUrl] : []);
    for (const mediaUrl of mediaUrls) {
      try {
        const parts = mediaUrl.split('/');
        const filename = parts[parts.length - 1];
        const publicId = filename.split('.')[0];
        await cloudinary.uploader.destroy(`nexora_posts/${publicId}`, {
          resource_type: post.mediaType === 'video' ? 'video' : 'image',
        });
      } catch (e) {
        console.warn('Cloudinary cleanup skipped:', e.message);
      }
    }

    await Post.findByIdAndDelete(id);

    return res.status(200).json({ success: true, deletedId: id });
  } catch (err) {
    console.error('deletePost error:', err);
    return res.status(500).json({ error: err.message });
  }
};


exports.getStoryViewers = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid story id' });
    }
    const story = await Story.findById(id)
      .populate('viewers', 'name username occupation profileImageUrl');
    if (!story) return res.status(404).json({ error: 'Story not found' });
    if (String(story.author) !== String(req.userId)) {
      return res.status(403).json({ error: 'Only the story owner can view this list' });
    }
    return res.status(200).json(story.viewers || []);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.markStorySeen = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid story id' });
    }

    const story = await Story.findById(id).select('author visibility');
    if (!story) return res.status(404).json({ error: 'Story not found' });
    const blockSets = await getBlockSets(req.userId);
    if (isBlockedBetween(blockSets.blockedByMe, blockSets.blockedMe, story.author)) {
      return res.status(404).json({ error: 'Story not found' });
    }
    if (String(story.author) !== String(req.userId) && story.visibility === 'friends') {
      const me = await User.findById(req.userId).select('following followers');
      const iFollow = (me?.following || []).some((id) => String(id) === String(story.author));
      const followsMe = (me?.followers || []).some((id) => String(id) === String(story.author));
      if (!(iFollow && followsMe)) {
        return res.status(403).json({ error: 'This story is for close friends only' });
      }
    }
    await Story.updateOne(
      { _id: id },
      { $addToSet: { viewers: req.userId } }
    );
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};