import { useEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Eye, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const STORY_DURATION = 5000;

export default function StoryViewer({ userId, token, onClose }) {
  const { user } = useAuth();
  const [stories, setStories] = useState([]);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [author, setAuthor] = useState(null);
  const timerRef = useRef(null);
  const startRef = useRef(0);
  const onCloseRef = useRef(onClose);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewers, setViewers] = useState([]);
  const [viewersLoading, setViewersLoading] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;

    api.getStoriesByUser(userId, token)
      .then((list) => {
        if (cancelled) return;
        const availableStories = Array.isArray(list) ? list : [];
        setStories(availableStories);
        setAuthor(availableStories[0]?.author || null);
      })
      .catch((error) => {
        if (!cancelled) console.error('Failed to load stories:', error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(timerRef.current);
    };
  }, [userId, token]);

  useEffect(() => {
    const story = stories[index];
    if (!story) return undefined;

    api.markStorySeen(story._id, token).catch((error) => {
      console.error('Failed to mark story as seen:', error);
    });

    if (story.mediaType === 'video') return undefined;

    startRef.current = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startRef.current;
      const nextProgress = Math.min(elapsed / STORY_DURATION, 1);
      setProgress(nextProgress);
      if (nextProgress >= 1) {
        if (index < stories.length - 1) {
          setProgress(0);
          setIndex((current) => current + 1);
        }
        else onCloseRef.current();
      } else {
        timerRef.current = requestAnimationFrame(tick);
      }
    };
    timerRef.current = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(timerRef.current);
  }, [index, stories, token]);

  const advance = () => {
    cancelAnimationFrame(timerRef.current);
    setProgress(0);
    if (index < stories.length - 1) setIndex((current) => current + 1);
    else onCloseRef.current();
  };

  const back = () => {
    cancelAnimationFrame(timerRef.current);
    setProgress(0);
    if (index > 0) setIndex((current) => current - 1);
    else onCloseRef.current();
  };

  const current = stories[index];
  const isOwner = Boolean(current?.author?._id && (
    String(current.author._id) === String(user?.id || user?._id)
  ));

  const openViewers = async () => {
    if (!current) return;
    setViewersOpen(true);
    setViewersLoading(true);
    try {
      setViewers(await api.getStoryViewers(current._id, token));
    } catch (error) {
      console.error('Failed to load story viewers:', error);
      setViewers([]);
    } finally {
      setViewersLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/95 z-[400] flex flex-col">
      <div className="flex items-center justify-between p-4 text-white relative z-20">
        <div className="flex items-center gap-2 min-w-0">
          {author && (
            <>
              <img
                src={
                  author.profileImageUrl ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(author.name)}`
                }
                alt={author.name}
                className="w-9 h-9 rounded-full border border-white/30"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{author.name}</p>
                <p className="text-[10px] text-white/60">
                  {current ? new Date(current.createdAt).toLocaleString() : ''}
                </p>
              </div>
            </>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-full hover:bg-white/10"
          aria-label="Close story viewer"
        >
          <X size={22} className="text-white" />
        </button>
      </div>

      <div className="flex gap-1 px-4">
        {stories.map((story, storyIndex) => (
          <div
            key={story._id}
            className="flex-1 h-[3px] bg-white/30 rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-white transition-none"
              style={{
                width:
                  storyIndex < index
                    ? '100%'
                    : storyIndex === index
                      ? `${progress * 100}%`
                      : '0%',
              }}
            />
          </div>
        ))}
      </div>

      <div className="flex-1 relative flex items-center justify-center">
        {loading ? (
          <p className="text-white text-sm">Loading…</p>
        ) : !current ? (
          <p className="text-white text-sm">Story not available.</p>
        ) : current.mediaType === 'video' ? (
          <video
            src={current.mediaUrl}
            className="max-h-full max-w-full"
            autoPlay
            controls
            playsInline
            onEnded={advance}
          />
        ) : (
          <img
            src={current.mediaUrl}
            alt="Story"
            className="max-h-full max-w-full object-contain select-none"
          />
        )}

        {current?.mediaType !== 'video' && (
          <div className="absolute inset-0 flex">
            <button
              onClick={back}
              className="w-1/3 h-full flex items-center justify-start pl-4 text-white/40 hover:text-white/80 transition"
              aria-label="Previous story"
            >
              <ChevronLeft size={32} />
            </button>
            <div className="w-1/3 h-full" />
            <button
              onClick={advance}
              className="w-1/3 h-full flex items-center justify-end pr-4 text-white/40 hover:text-white/80 transition"
              aria-label="Next story"
            >
              <ChevronRight size={32} />
            </button>
          </div>
        )}
        {isOwner && current && (
          <button
            type="button"
            onClick={openViewers}
            className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs font-bold text-white"
          >
            <Eye size={15} /> Viewers
          </button>
        )}
      </div>

      {viewersOpen && (
        <div className="absolute inset-0 z-[500] flex items-end justify-center bg-black/60 sm:items-center" onClick={() => setViewersOpen(false)}>
          <div className="max-h-[70vh] w-full max-w-sm overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Viewed by</h3>
              <button type="button" onClick={() => setViewersOpen(false)} className="rounded-full p-1.5 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            {viewersLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-gray-400" /></div>
            ) : viewers.length === 0 ? (
              <p className="py-8 text-center text-xs text-gray-400">No views yet</p>
            ) : (
              viewers.map((viewer) => (
                <div key={viewer._id} className="flex items-center gap-3 rounded-xl p-2">
                  <img src={viewer.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(viewer.name)}`} alt="" className="h-10 w-10 rounded-full border border-gray-200" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{viewer.name}</p>
                    <p className="truncate text-[10px] text-gray-500">{viewer.occupation || 'Member'}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
