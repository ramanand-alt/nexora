import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Loader2, Pause, Play, Users, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const STORY_DURATION = 5000;

export default function StoryViewer({ userId, token, onClose, allStories = [], onSwitchAuthor }) {
  const { user } = useAuth();
  const [stories, setStories] = useState([]);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [author, setAuthor] = useState(null);
  const [paused, setPaused] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewers, setViewers] = useState([]);
  const [viewersLoading, setViewersLoading] = useState(false);
  const timerRef = useRef(null);
  const startRef = useRef(0);
  const onCloseRef = useRef(onClose);

  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setIndex(0);
    setProgress(0);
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
    if (story.mediaType === 'video' || paused) return undefined;

    startRef.current = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startRef.current;
      const nextProgress = Math.min(elapsed / STORY_DURATION, 1);
      setProgress(nextProgress);
      if (nextProgress >= 1) {
        if (index < stories.length - 1) {
          setProgress(0);
          setIndex((current) => current + 1);
        } else {
          onCloseRef.current?.();
        }
      } else {
        timerRef.current = requestAnimationFrame(tick);
      }
    };
    timerRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timerRef.current);
  }, [index, stories, token, paused]);

  const advance = () => {
    cancelAnimationFrame(timerRef.current);
    setProgress(0);
    if (index < stories.length - 1) setIndex((current) => current + 1);
    else onCloseRef.current?.();
  };

  const back = () => {
    cancelAnimationFrame(timerRef.current);
    setProgress(0);
    if (index > 0) setIndex((current) => current - 1);
    else onCloseRef.current?.();
  };

  const current = stories[index];
  const isOwner = Boolean(current?.author?._id &&
    String(current.author._id) === String(user?.id || user?._id));

  const authorGroups = useMemo(() => {
    const groups = new Map();
    for (const story of allStories) {
      const id = story.authorId || story.author?._id;
      if (id && !groups.has(String(id))) groups.set(String(id), story);
    }
    return Array.from(groups.values());
  }, [allStories]);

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
    <div className="fixed inset-0 z-[400] flex bg-black">
      <aside className="hidden w-72 shrink-0 flex-col border-r border-white/10 bg-[#0A0E27] lg:flex">
        <div className="border-b border-white/10 p-4">
          <p className="text-sm font-bold text-white">Stories</p>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {authorGroups.map((group) => {
            const groupId = group.authorId || group.author?._id;
            const active = String(groupId) === String(userId);
            return (
              <button
                type="button"
                key={groupId}
                onClick={() => onSwitchAuthor?.(groupId)}
                className={`flex w-full items-center gap-3 rounded-xl p-2 text-left ${active ? 'bg-white/10' : 'hover:bg-white/5'}`}
              >
                <img
                  src={group.author?.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(group.author?.name || 'User')}`}
                  alt=""
                  className="h-12 w-12 rounded-full border-2 border-white object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{group.author?.name || 'User'}</p>
                  <p className="text-[10px] text-white/50">
                    {group.createdAt ? new Date(group.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="relative z-20 flex items-center justify-between p-3 text-white sm:p-4">
          <div className="flex min-w-0 items-center gap-2">
            {author && (
              <>
                <img
                  src={author.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(author.name)}`}
                  alt=""
                  className="h-9 w-9 rounded-full border border-white/30"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{author.name}</p>
                  <p className="text-[10px] text-white/60">{current ? new Date(current.createdAt).toLocaleString() : ''}</p>
                </div>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {current?.visibility === 'friends' && (
              <span className="hidden items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-300 sm:flex">
                <Users size={11} /> Close Friends
              </span>
            )}
            {isOwner && current && (
              <button type="button" onClick={openViewers} className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">
                <Eye size={13} /> Viewers
              </button>
            )}
            <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="Close story viewer">
              <X size={22} />
            </button>
          </div>
        </div>

        <div className="flex gap-1 px-3 sm:px-6">
          {stories.map((story, storyIndex) => (
            <div key={story._id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className="h-full bg-white"
                style={{ width: storyIndex < index ? '100%' : storyIndex === index ? `${progress * 100}%` : '0%' }}
              />
            </div>
          ))}
        </div>

        <div className="relative flex flex-1 items-center justify-center min-h-0 px-2 py-2">
          {loading ? (
            <p className="text-sm text-white">Loading…</p>
          ) : !current ? (
            <p className="text-sm text-white">Story not available.</p>
          ) : current.mediaType === 'video' ? (
            <video src={current.mediaUrl} className="max-h-full max-w-full rounded-xl" autoPlay playsInline onEnded={advance} />
          ) : (
            <img src={current.mediaUrl} alt="Story" className="max-h-full max-w-full select-none rounded-xl object-contain" />
          )}

          {current && (
            <div className="absolute inset-0 flex">
              <button type="button" onClick={back} aria-label="Previous story" className="flex w-[33%] items-center justify-start pl-3 text-white/40 hover:text-white/80">
                <ChevronLeft size={32} />
              </button>
              <div className="w-[34%]" />
              <button type="button" onClick={advance} aria-label="Next story" className="flex w-[33%] items-center justify-end pr-3 text-white/40 hover:text-white/80">
                <ChevronRight size={32} />
              </button>
            </div>
          )}
        </div>

        {current?.mediaType !== 'video' && current && (
          <div className="flex justify-center pb-4">
            <button type="button" onClick={() => setPaused((value) => !value)} className="rounded-full bg-white/10 p-2 text-white" aria-label={paused ? 'Resume' : 'Pause'}>
              {paused ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}
            </button>
          </div>
        )}
      </div>

      {viewersOpen && (
        <div className="absolute inset-0 z-[500] flex items-end justify-center bg-black/60 sm:items-center" onClick={() => setViewersOpen(false)}>
          <div className="max-h-[70vh] w-full max-w-sm overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Viewed by</h3>
              <button type="button" onClick={() => setViewersOpen(false)} className="rounded-full p-1.5 hover:bg-gray-100"><X size={18} /></button>
            </div>
            {viewersLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-gray-400" /></div>
            ) : viewers.length === 0 ? (
              <p className="py-8 text-center text-xs text-gray-400">No views yet</p>
            ) : viewers.map((viewer) => (
              <div key={viewer._id} className="flex items-center gap-3 rounded-xl p-2">
                <img src={viewer.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(viewer.name)}`} alt="" className="h-10 w-10 rounded-full border border-gray-200" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-gray-900">{viewer.name}</p>
                  <p className="truncate text-[10px] text-gray-500">{viewer.occupation || 'Member'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
