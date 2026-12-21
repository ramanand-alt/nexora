import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Loader2, MessageCircle, Send, Trash2, X } from 'lucide-react';
import { api } from '../lib/api';
import { profileUrl } from '../lib/profileUrl';

const getId = (value) => String(value?._id || value?.id || value || '');

function getAvatar(user) {
  if (user?.profileImageUrl) return user.profileImageUrl;
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(
    user?.name || 'User'
  )}`;
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

export default function PostComments({
  postId,
  postAuthorId,
  comments = [],
  currentUser,
  token,
  onCommentsChange,
  highlightCommentId,
  highlightReplyId,
  readOnly = false,
}) {
  const navigate = useNavigate();
  const requireLogin = () => {
    if (!readOnly) return false;
    navigate('/login', { state: { from: window.location.pathname } });
    return true;
  };
  const currentUserId = getId(currentUser?._id || currentUser?.id);
  const isPostAuthor = currentUserId && currentUserId === getId(postAuthorId);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [pendingAction, setPendingAction] = useState('');
  const [error, setError] = useState('');
  const commentsRef = useRef(comments);

  useEffect(() => {
    commentsRef.current = comments;
  }, [comments]);

  const publishComments = (nextComments) => {
    commentsRef.current = nextComments;
    onCommentsChange(nextComments);
  };

  const updateComment = (commentId, updater) => {
    publishComments(
      commentsRef.current.map((comment) =>
        getId(comment) === String(commentId) ? updater(comment) : comment
      )
    );
  };

  const toggleLike = async (comment) => {
    if (requireLogin()) return;
    const commentId = getId(comment);
    if (!commentId || pendingAction) return;

    const likes = comment.likes || [];
    const wasLiked = likes.some((id) => getId(id) === currentUserId);
    const nextLiked = !wasLiked;
    const optimisticLikes = nextLiked
      ? [...likes, currentUserId]
      : likes.filter((id) => getId(id) !== currentUserId);

    setPendingAction(`like:${commentId}`);
    setError('');
    updateComment(commentId, (current) => ({ ...current, likes: optimisticLikes }));
    try {
      const result = await api.toggleCommentLike(postId, commentId, token);
      updateComment(commentId, (current) => ({
        ...current,
        likes: Array.isArray(result.likes) ? result.likes : optimisticLikes,
      }));
      if (result.notificationError) setError(result.notificationError);
    } catch (requestError) {
      updateComment(commentId, (current) => ({ ...current, likes }));
      setError(requestError.message || 'Could not update comment like.');
    } finally {
      setPendingAction('');
    }
  };

  const submitReply = async (event, commentId) => {
    event.preventDefault();
    if (requireLogin()) return;
    const text = replyText.trim();
    if (!text || text.length > 1000 || pendingAction) return;

    setPendingAction(`reply:${commentId}`);
    setError('');
    try {
      const result = await api.replyToComment(postId, commentId, text, token);
      updateComment(commentId, (comment) => ({
        ...comment,
        replies: [...(comment.replies || []), result.reply],
      }));
      if (result.notificationError) setError(result.notificationError);
      setReplyText('');
      setReplyingTo(null);
    } catch (requestError) {
      setError(requestError.message || 'Could not send reply.');
    } finally {
      setPendingAction('');
    }
  };

  const removeComment = async (comment) => {
    if (requireLogin()) return;
    const commentId = getId(comment);
    if (
      !commentId ||
      pendingAction ||
      !window.confirm('Delete this comment and its replies?')
    ) {
      return;
    }

    setPendingAction(`delete:${commentId}`);
    setError('');
    try {
      await api.deleteComment(postId, commentId, token);
      publishComments(
        commentsRef.current.filter((item) => getId(item) !== commentId)
      );
    } catch (requestError) {
      setError(requestError.message || 'Could not delete comment.');
    } finally {
      setPendingAction('');
    }
  };

  const removeReply = async (comment, reply) => {
    if (requireLogin()) return;
    const commentId = getId(comment);
    const replyId = getId(reply);
    if (
      !commentId ||
      !replyId ||
      pendingAction ||
      !window.confirm('Delete this reply?')
    ) {
      return;
    }

    setPendingAction(`delete-reply:${replyId}`);
    setError('');
    try {
      await api.deleteCommentReply(postId, commentId, replyId, token);
      updateComment(commentId, (current) => ({
        ...current,
        replies: (current.replies || []).filter(
          (item) => getId(item) !== replyId
        ),
      }));
    } catch (requestError) {
      setError(requestError.message || 'Could not delete reply.');
    } finally {
      setPendingAction('');
    }
  };

  return (
    <div className="space-y-3">
      {comments.length === 0 ? (
        <p className="text-xs text-gray-400 text-center py-2">
          Be the first to comment.
        </p>
      ) : (
        comments.map((comment, index) => {
          const commentId = getId(comment);
          const commentAuthorId = getId(comment.user);
          const commentLikes = comment.likes || [];
          const isLiked = commentLikes.some(
            (id) => getId(id) === currentUserId
          );
          const canDeleteComment =
            isPostAuthor || currentUserId === commentAuthorId;

          return (
            <article
              key={commentId || index}
              id={`comment-${commentId}`}
              className={`flex items-start gap-2 rounded-xl scroll-mt-24 ${
                String(highlightCommentId || '') === commentId
                  ? 'ring-2 ring-[#00A3FF]/50'
                  : ''
              }`}
            >
              <button
                type="button"
                onClick={() => comment.user && navigate(profileUrl(comment.user))}
                className="shrink-0 rounded-full"
              >
                <img
                  src={getAvatar(comment.user)}
                  alt=""
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
              </button>
              <div className="min-w-0 flex-1">
                <div className="bg-gray-50 rounded-xl rounded-tl-none px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => comment.user && navigate(profileUrl(comment.user))}
                      className="text-xs font-bold text-gray-900 truncate hover:underline"
                    >
                      {comment.user?.name || 'User'}
                    </button>
                    <time className="text-[10px] text-gray-400 shrink-0">
                      {formatDate(comment.createdAt)}
                    </time>
                  </div>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                    {comment.text}
                  </p>
                </div>

                <div className="flex items-center gap-4 px-2 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleLike(comment)}
                    disabled={!commentId || Boolean(pendingAction)}
                    aria-label={isLiked ? 'Unlike comment' : 'Like comment'}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold disabled:opacity-50 ${
                      isLiked ? 'text-rose-600' : 'text-gray-500 hover:text-rose-600'
                    }`}
                  >
                    {pendingAction === `like:${commentId}` ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Heart size={13} className={isLiked ? 'fill-current' : ''} />
                    )}
                    {isLiked ? 'Liked' : 'Like'}
                    {commentLikes.length ? ` · ${commentLikes.length}` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingTo(replyingTo === commentId ? null : commentId);
                      setReplyText('');
                      setError('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 hover:text-[#00A3FF]"
                  >
                    <MessageCircle size={13} />
                    Reply{comment.replies?.length ? ` · ${comment.replies.length}` : ''}
                  </button>
                  {canDeleteComment && (
                    <button
                      type="button"
                      onClick={() => removeComment(comment)}
                      disabled={Boolean(pendingAction)}
                      aria-label="Delete comment"
                      className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-gray-400 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  )}
                </div>

                {comment.replies?.length > 0 && (
                  <div className="mt-2 ml-3 pl-3 border-l-2 border-blue-100 space-y-2">
                    {comment.replies.map((reply, replyIndex) => {
                      const replyId = getId(reply);
                      const canDeleteReply =
                        isPostAuthor ||
                        currentUserId === commentAuthorId ||
                        currentUserId === getId(reply.user);
                      return (
                        <div
                          key={replyId || replyIndex}
                          id={`reply-${replyId}`}
                          className={`flex items-start gap-2 rounded-lg scroll-mt-24 ${
                            String(highlightReplyId || '') === replyId
                              ? 'ring-2 ring-[#00A3FF]/50'
                              : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => reply.user && navigate(profileUrl(reply.user))}
                            className="shrink-0 rounded-full"
                          >
                            <img
                              src={getAvatar(reply.user)}
                              alt=""
                              className="w-6 h-6 rounded-full object-cover shrink-0"
                            />
                          </button>
                          <div className="min-w-0 flex-1 bg-blue-50/60 rounded-lg px-2.5 py-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => reply.user && navigate(profileUrl(reply.user))}
                                className="text-[11px] font-bold text-gray-800 truncate hover:underline"
                              >
                                {reply.user?.name || 'User'}
                              </button>
                              <time className="text-[9px] text-gray-400 shrink-0">
                                {formatDate(reply.createdAt)}
                              </time>
                            </div>
                            <p className="text-xs text-gray-700 whitespace-pre-wrap break-words">
                              {reply.text}
                            </p>
                          </div>
                          {canDeleteReply && (
                            <button
                              type="button"
                              onClick={() => removeReply(comment, reply)}
                              disabled={Boolean(pendingAction)}
                              aria-label="Delete reply"
                              className="p-1 text-gray-400 hover:text-red-600 disabled:opacity-50"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {replyingTo === commentId && (
                  <form
                    onSubmit={(event) => submitReply(event, commentId)}
                    className="mt-2 flex items-center gap-2"
                  >
                    <input
                      autoFocus
                      value={replyText}
                      maxLength={1000}
                      onChange={(event) => setReplyText(event.target.value)}
                      placeholder={`Reply to ${comment.user?.name || 'comment'}...`}
                      className="min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#00A3FF]"
                      disabled={Boolean(pendingAction)}
                    />
                    <button
                      type="submit"
                      disabled={!replyText.trim() || Boolean(pendingAction)}
                      aria-label="Send reply"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00A3FF] text-white disabled:opacity-40"
                    >
                      {pendingAction === `reply:${commentId}` ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Send size={14} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyText('');
                      }}
                      aria-label="Cancel reply"
                      className="p-1 text-gray-400 hover:text-gray-700"
                    >
                      <X size={15} />
                    </button>
                  </form>
                )}
              </div>
            </article>
          );
        })
      )}
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
