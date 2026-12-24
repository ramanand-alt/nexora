// client/src/components/PostCard.jsx
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame, MessageCircle, Share2, Bookmark, Send, MoreHorizontal,
  Globe, Users, Lock, Loader2,
  Pencil, Trash2, X, Save,
  Maximize2, TrendingUp,
} from 'lucide-react';
import { api } from '../lib/api';
import ShareSheet from './ShareSheet';
import PostComments from './PostComments';
import RichTextContent from './RichTextContent';
import { getRichTextPlainText } from '../lib/richText';
import PostLikersModal from './posts/PostLikersModal';
import NameWithBadge from './NameWithBadge';
import { profileUrl } from '../lib/profileUrl';

const visibilityMeta = {
  public:     { icon: Globe,  label: 'Public',     color: 'text-green-600' },
  companions: { icon: Users,  label: 'Companions', color: 'text-blue-600'  },
  private:    { icon: Lock,   label: 'Private',    color: 'text-amber-600' },
};

const getUserAvatar = (author) => {
  const avatar =
    author?.profileImageUrl || author?.avatar || author?.profilePictureUrl;
  if (typeof avatar === 'string' && avatar.trim()) return avatar;
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(
    author?.name || 'User'
  )}&backgroundColor=E6F0FF`;
};

export default function PostCard({
  post,
  currentUser,
  token,
  onUpdate,
  onDelete,
  showVisibilityControl = false,
  initialCommentsOpen = false,
  showFullContent = false,
  highlightCommentId,
  highlightReplyId,
  onMediaClick,
  readOnly = false,
}) {
  const navigate = useNavigate();
  const postCardRef = useRef(null);
  const seenPostIdRef = useRef(null);

  const requireLogin = () => {
    if (!readOnly) return false;
    navigate('/login', {
      replace: false,
      state: { from: window.location.pathname },
    });
    return true;
  };

  const [likes, setLikes]       = useState(post.likes || []);
  const [saves, setSaves]       = useState(post.saves || []);
  const [shares, setShares]     = useState(post.shares || 0);
  const [visibility, setVis]    = useState(post.visibility || 'public');
  const [content, setContent]   = useState(post.content || '');
  const comments = post.comments || [];

  const [showComments, setShowComments] = useState(initialCommentsOpen);
  const [contentExpanded, setContentExpanded] = useState(false);
  const [commentText, setCommentText]   = useState('');
  const [submitting, setSubmitting]     = useState(false);
  const [shareOpen, setShareOpen]       = useState(false);
  const [loadingLike, setLoadingLike]   = useState(false);
  const [loadingSave, setLoadingSave]   = useState(false);
  const [likersOpen, setLikersOpen] = useState(false);

  // ----- 3-dot menu state -----
  const [menuOpen, setMenuOpen]   = useState(false);
  const [editOpen, setEditOpen]   = useState(false);
  const [editText, setEditText]   = useState(post.content || '');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting]     = useState(false);
  const menuRef = useRef(null);

  const userId = currentUser?.id || currentUser?._id;
  const author = post.author || currentUser;
  const authorId =
    author && typeof author === 'object'
      ? author._id || author.id
      : author;
  const business = post.business || null;
  const isBusinessPost = Boolean(business?._id);
  const displayName = isBusinessPost
    ? (business.brandName || business.legalName || 'Business')
    : (author?.name || 'Unknown User');
  const displayAvatar = isBusinessPost
    ? (business.logoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}`)
    : getUserAvatar(author);
  const profileLink = isBusinessPost
    ? `/company/${business._id}`
    : profileUrl(author);
  const isOwner = Boolean(
    userId && authorId && String(authorId) === String(userId)
  );

  const isLiked = likes.some((l) => String(l?._id || l) === String(userId));
  const isSaved = saves.some((s) => String(s?._id || s) === String(userId));

  const sync = (patch) => onUpdate?.({ _id: post._id, ...patch });

  useEffect(() => {
    const postId = String(post._id || '');
    const target = postCardRef.current;
    if (
      !token ||
      !postId ||
      !target ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      const hasBeenViewed = entries.some((entry) => entry.isIntersecting);
      if (!hasBeenViewed || seenPostIdRef.current === postId) return;

      seenPostIdRef.current = postId;
      observer.unobserve(target);
      api.markPostSeen(postId, token).catch((err) => {
        console.error('Failed to mark post as seen:', err);
      });
    }, { threshold: 0.1 });

    observer.observe(target);
    return () => observer.disconnect();
  }, [post._id, token]);

  // ----- close menu on outside click / escape -----
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onEsc = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen]);

  // ---------------- LIKE ----------------
  const handleLike = async () => {
    if (requireLogin()) return;
    if (loadingLike) return;
    setLoadingLike(true);
    const prev = likes;
    const next = isLiked
      ? likes.filter((l) => String(l?._id || l) !== String(userId))
      : [...likes, userId];
    setLikes(next);
    sync({ likes: next });
    try {
      const res = await api.toggleLike(post._id, token);
      if (typeof res?.isLiked === 'boolean' && res.isLiked !== !isLiked) {
        setLikes(
          res.isLiked
            ? [...prev, userId]
            : prev.filter((l) => String(l?._id || l) !== String(userId))
        );
      }
    } catch (err) {
      setLikes(prev);
      sync({ likes: prev });
      alert(err.message || 'Failed to like');
    } finally {
      setLoadingLike(false);
    }
  };

  // ---------------- SAVE ----------------
  const handleSave = async () => {
    if (requireLogin()) return;
    if (loadingSave) return;
    setLoadingSave(true);
    const prev = saves;
    const next = isSaved
      ? saves.filter((s) => String(s?._id || s) !== String(userId))
      : [...saves, userId];
    setSaves(next);
    sync({ saves: next });
    try {
      await api.toggleSave(post._id, token);
    } catch (err) {
      setSaves(prev);
      sync({ saves: prev });
      alert(err.message || 'Failed to save');
    } finally {
      setLoadingSave(false);
    }
  };

  // ---------------- COMMENT ----------------
  const handleCommentSubmit = async (e) => {
    if (requireLogin()) return;
    e?.preventDefault?.();
    const text = commentText.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      const res = await api.addComment(post._id, text, token);
      const added =
        res?.comment || {
          user: { _id: userId, name: currentUser?.name || 'You' },
          text,
          createdAt: new Date().toISOString(),
        };
      const next = [...comments, added];
      sync({ comments: next });
      setCommentText('');
    } catch (err) {
      alert(err.message || 'Failed to comment');
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------- VISIBILITY ----------------
  const handleVisibility = async (v) => {
    const prev = visibility;
    setVis(v);
    setMenuOpen(false);
    try {
      await api.updatePostVisibility(post._id, v, token);
      sync({ visibility: v });
    } catch (err) {
      setVis(prev);
      alert(err.message || 'Failed to update visibility');
    }
  };

  // ---------------- EDIT ----------------
  const openEdit = () => {
    setEditText(content);
    setEditOpen(true);
    setMenuOpen(false);
  };

  const saveEdit = async () => {
    const trimmed = editText.trim();
    if (!trimmed) return alert('Post content cannot be empty');
    if (trimmed === content) {
      setEditOpen(false);
      return;
    }
    setSavingEdit(true);
    try {
      const res = await api.updatePost(post._id, { content: trimmed }, token);
      // backend returns the populated post
      const updated = res?.content ? res : { ...post, content: trimmed };
      setContent(updated.content);
      sync({ content: updated.content });
      setEditOpen(false);
    } catch (err) {
      alert(err.message || 'Failed to update post');
    } finally {
      setSavingEdit(false);
    }
  };

  // ---------------- DELETE ----------------
  const confirmDelete = async () => {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await api.deletePost(post._id, token);
      onDelete?.(post._id);
      // don't set state — the parent will unmount this card
    } catch (err) {
      alert(err.message || 'Failed to delete post');
      setDeleting(false);
    }
  };

  const vMeta = visibilityMeta[visibility] || visibilityMeta.public;
  const VIcon = vMeta.icon;
  const contentWords = getRichTextPlainText(content).trim().split(/\s+/).filter(Boolean);
  const hasMoreContent = contentWords.length > 25;
  const contentIsClamped = !showFullContent && !contentExpanded && hasMoreContent;
  const mediaList = Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0
    ? post.mediaUrls
    : post.mediaUrl
      ? [post.mediaUrl]
      : [];
  const isImagePost = post.mediaType === 'image' || (
    post.mediaType === 'none' && mediaList.length > 0
  );
  const openPost = () => {
    // Reading a post remains available to guests.
    if (post.promoted && post.promotedType === 'job' && post.promotedRef) {
      navigate(`/job/${post.promotedRef}`);
    } else if (post.promoted && post.promotedType === 'event' && post.promotedRef) {
      navigate(`/events/${post.promotedRef}`);
    } else if (post.promoted && post.promotedType === 'business' && post.business?._id) {
      navigate(`/company/${post.business._id}`);
    } else if (onMediaClick) onMediaClick();
    else navigate(`/post/${post._id}`);
  };
  const handleContentClick = (event) => {
    if (event.target.closest('a')) return;
    openPost();
  };

  return (
    <div
      ref={postCardRef}
      data-post-id={post._id}
      className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
    >
      {/* HEADER */}
      <div className="p-4 flex items-center justify-between">
        <div
          className="flex items-center gap-3 cursor-pointer min-w-0"
          onClick={() => {
            if (readOnly) return requireLogin();
            if (profileLink) navigate(profileLink);
          }}
        >
          <img
            src={displayAvatar}
            alt={displayName}
            className={`w-10 h-10 border border-gray-200 object-cover shrink-0 ${isBusinessPost ? 'rounded-xl' : 'rounded-full'}`}
          />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1">
              <NameWithBadge
                name={displayName}
                plan={isBusinessPost ? undefined : author?.plan}
                className="text-sm font-bold text-gray-900"
              />
              {isBusinessPost && (
                <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700">
                  BUSINESS
                </span>
              )}
              {post.promoted && (
                <span className="shrink-0 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">
                  <TrendingUp size={10} /> Promoted
                </span>
              )}
            </h3>
            <p className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
              {new Date(post.createdAt).toLocaleDateString()} •{' '}
              <VIcon size={10} className={vMeta.color} />
              <span className={vMeta.color}>{vMeta.label}</span>
            </p>
          </div>
        </div>

        {/* 3-DOT MENU (owner only) */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400"
            aria-label="Post options"
          >
            <MoreHorizontal size={20} />
          </button>

          <AnimatePresence>
            {menuOpen && isOwner && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-100 rounded-xl shadow-xl z-50 overflow-hidden"
              >
                <button
                  onClick={openEdit}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <Pencil size={14} className="text-[#00A3FF]" /> Edit Post
                </button>

                {showVisibilityControl && (
                  <>
                    <div className="border-t border-gray-100" />
                    <div className="px-4 pt-2 pb-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      Visibility
                    </div>
                    {[
                      { value: 'public',     label: 'Public',     icon: Globe },
                      { value: 'companions', label: 'Companions', icon: Users },
                      { value: 'private',    label: 'Private',    icon: Lock  },
                    ].map(({ value, label, icon: Icon }) => (
                      <button
                        key={value}
                        onClick={() => handleVisibility(value)}
                        className={`w-full flex items-center justify-between px-4 py-2 text-xs font-semibold hover:bg-gray-50 ${
                          visibility === value ? 'text-[#00A3FF]' : 'text-gray-700'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon size={14} /> {label}
                        </span>
                        {visibility === value && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#00A3FF]" />
                        )}
                      </button>
                    ))}
                  </>
                )}

                <div className="border-t border-gray-100" />
                <button
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                >
                  {deleting ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                  Delete Post
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* CONTENT */}
      {content && (
        <div className="px-4 pb-3">
          <div
            role="button"
            tabIndex={0}
            onClick={handleContentClick}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openPost();
              }
            }}
            className="w-full text-left text-sm text-gray-800 leading-relaxed break-words cursor-pointer"
          >
            <RichTextContent
              html={content}
              className={contentIsClamped ? 'line-clamp-5' : ''}
            />
          </div>
          {contentIsClamped && (
            <button
              type="button"
              onClick={() => setContentExpanded(true)}
              className="mt-1 text-xs font-semibold text-[#00A3FF] hover:underline"
            >
              more...
            </button>
          )}
        </div>
      )}

      {/* MEDIA */}
      {mediaList.length > 0 && isImagePost && (
        <div className="w-full bg-gray-100">
          {mediaList.length === 1 ? (
            <button type="button" onClick={openPost} className="w-full">
              <img
                src={mediaList[0]}
                alt="Post media"
                className="w-full max-h-96 object-cover"
              />
            </button>
          ) : (
            <div
              className={`grid gap-0.5 ${
                mediaList.length === 2
                  ? 'grid-cols-2'
                  : mediaList.length === 4
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
              }`}
            >
              {mediaList.slice(0, 5).map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={openPost}
                  className="relative aspect-square overflow-hidden"
                >
                  <img src={url} alt={`Post media ${index + 1}`} className="w-full h-full object-cover" />
                  {index === 4 && mediaList.length > 5 && (
                    <span className="absolute inset-0 bg-black/50 text-white text-lg font-bold flex items-center justify-center">
                      +{mediaList.length - 5}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {mediaList.length > 0 && post.mediaType === 'video' && (
        <div className="relative w-full max-h-96 overflow-hidden bg-black">
          <video src={mediaList[0]} controls className="w-full h-full max-h-96" />
          <button
            type="button"
            onClick={openPost}
            aria-label="Open full post"
            className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      )}

      {/* STATS */}
      <div className="px-4 py-2 flex items-center justify-between text-[10px] text-gray-500 border-b border-gray-100">
        <div className="flex items-center gap-1">
          <span className="bg-[#00A3FF] text-white rounded-full w-4 h-4 flex items-center justify-center">
            <Flame size={10} className="fill-white" />
          </span>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setLikersOpen(true);
            }}
            className="ml-0.5 font-medium hover:underline"
          >
            {likes.length}
          </button>
        </div>
        <div className="flex gap-2 font-medium">
          <button
            type="button"
            onClick={() => setShowComments(true)}
            className="hover:text-[#00A3FF]"
            aria-label={`Open ${comments.length} comments`}
          >
            {comments.length} comments
          </button>
          <span>•</span>
          <span>{shares} shares</span>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="px-2 py-1 flex items-center justify-between">
        <button
          onClick={handleLike}
          disabled={loadingLike}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition disabled:opacity-70 ${
            isLiked ? 'text-[#00A3FF] bg-blue-50' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          {isLiked ? <Flame size={16} className="fill-[#00A3FF]" /> : <Flame size={16} />}
          {isLiked ? 'Liked' : 'Like'}
        </button>

        <button
          onClick={() => {
            setShowComments((v) => !v);
          }}
          className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 rounded-lg transition"
        >
          <MessageCircle size={16} /> Comment
        </button>

        <button
          onClick={() => {
            if (!requireLogin()) setShareOpen(true);
          }}
          className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 rounded-lg transition"
        >
          <Share2 size={16} /> Share
        </button>

        <button
          onClick={handleSave}
          disabled={loadingSave}
          className={`px-3 py-2 transition disabled:opacity-70 ${
            isSaved ? 'text-[#00A3FF]' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <Bookmark size={16} className={isSaved ? 'fill-[#00A3FF]' : ''} />
        </button>
      </div>

      {/* COMMENTS */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-gray-100 bg-white"
          >
            <div className="p-3 max-h-80 overflow-y-auto">
              <PostComments
                postId={post._id}
                postAuthorId={authorId}
                comments={comments}
                currentUser={currentUser}
                token={token}
                highlightCommentId={highlightCommentId}
                highlightReplyId={highlightReplyId}
                readOnly={readOnly}
                onCommentsChange={(nextComments) => sync({ comments: nextComments })}
              />
            </div>
            <form
              onSubmit={handleCommentSubmit}
              className="flex items-center gap-2 p-2 border-t border-gray-100"
            >
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={1000}
                placeholder={readOnly ? 'Log in to comment' : 'Write a comment...'}
                className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded-full px-3 py-2 outline-none focus:ring-2 focus:ring-[#00A3FF]"
                disabled={submitting || readOnly}
              />
              <button
                type="submit"
                disabled={submitting || !commentText.trim()}
                className="bg-[#00A3FF] text-white rounded-full w-8 h-8 flex items-center justify-center disabled:opacity-40"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SHARE SHEET */}
      <AnimatePresence>
        {shareOpen && (
          <ShareSheet
            post={{ ...post, content, url: `${window.location.origin}/post/${post._id}` }}
            token={token}
            onClose={() => setShareOpen(false)}
            onShared={() => {
              const n = shares + 1;
              setShares(n);
              sync({ shares: n });
            }}
          />
        )}
      </AnimatePresence>

      {likersOpen && (
        <PostLikersModal
          postId={post._id}
          token={token}
          onClose={() => setLikersOpen(false)}
        />
      )}

      {/* EDIT MODAL */}
      <AnimatePresence>
        {editOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[300] flex items-center justify-center p-4"
            onClick={() => !savingEdit && setEditOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl w-full max-w-lg shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                <h3 className="text-base font-bold text-gray-900">Edit Post</h3>
                <button
                  onClick={() => !savingEdit && setEditOpen(false)}
                  className="p-1.5 rounded-full hover:bg-gray-100"
                >
                  <X size={18} className="text-gray-500" />
                </button>
              </div>
              <div className="p-5 space-y-3">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={6}
                  className="w-full text-sm bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#00A3FF] resize-none"
                  placeholder="What's on your mind?"
                  disabled={savingEdit}
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => setEditOpen(false)}
                    disabled={savingEdit}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveEdit}
                    disabled={savingEdit || !editText.trim()}
                    className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#00A3FF] hover:bg-blue-600 flex items-center gap-2 disabled:opacity-60"
                  >
                    {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    Save
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}