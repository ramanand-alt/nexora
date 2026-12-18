import { useEffect, useState } from 'react';
import { Loader2, Star, Trash2 } from 'lucide-react';
import { api } from '../lib/api';

export default function RatingWidget({ userId, token, canRate }) {
  const [summary, setSummary] = useState({ average: 0, count: 0 });
  const [myRating, setMyRating] = useState(null);
  const [hover, setHover] = useState(0);
  const [stars, setStars] = useState(0);
  const [review, setReview] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [ratingsResult, myResult] = await Promise.all([
        api.getUserRatings(userId, token).catch(() => ({ summary: { average: 0, count: 0 }, ratings: [] })),
        canRate ? api.getMyRatingOf(userId, token).catch(() => null) : Promise.resolve(null),
      ]);
      setSummary(ratingsResult?.summary || { average: 0, count: 0 });
      setMyRating(myResult);
      setStars(0);
      setReview('');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, token, canRate]);

  const submit = async () => {
    if (!stars) return;
    setError('');
    setSaving(true);
    try {
      const result = await api.rateUser(userId, { stars, review: review.trim() }, token);
      setSummary(result.summary || summary);
      setMyRating(result.rating);
    } catch (err) {
      const message = err.message || 'Failed to save rating';
      setError(message);
      if (message.toLowerCase().includes('already rated')) await load();
    } finally {
      setSaving(false);
    }
  };

  const deleteRating = async () => {
    if (!window.confirm('Delete your rating? You can submit a new one after deleting.')) return;
    setError('');
    setDeleting(true);
    try {
      const result = await api.deleteRating(userId, token);
      setSummary(result.summary || summary);
      setMyRating(null);
      setStars(0);
      setReview('');
    } catch (err) {
      setError(err.message || 'Failed to delete rating');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return null;

  const display = hover || stars || Math.round(summary.average || 0);
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
      <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
        <Star size={16} className="text-amber-400 fill-amber-400" /> Rating &amp; Reviews
      </h3>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((number) => (
            <Star key={number} size={18} className={number <= Math.round(summary.average || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'} />
          ))}
        </div>
        <p className="text-sm font-bold text-gray-900">{summary.average || 0}</p>
        <p className="text-xs text-gray-500">({summary.count || 0} ratings)</p>
      </div>
      {canRate && myRating && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-3 mb-3">
          <p className="text-xs font-bold text-green-800 mb-2">You rated this profile</p>
          <div className="flex items-center gap-0.5 mb-2">
            {[1, 2, 3, 4, 5].map((number) => (
              <Star key={number} size={16} className={number <= myRating.stars ? 'text-amber-400 fill-amber-400' : 'text-gray-300'} />
            ))}
          </div>
          {myRating.review && <p className="text-xs text-green-900 whitespace-pre-wrap mb-2">{myRating.review}</p>}
          <p className="text-[10px] text-green-700 mb-3">Ratings cannot be edited. Delete yours to submit a new one.</p>
          {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
          <button type="button" onClick={deleteRating} disabled={deleting} className="w-full py-2 rounded-lg text-xs font-bold text-red-600 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-50 flex items-center justify-center gap-1.5">
            {deleting ? <><Loader2 size={12} className="animate-spin" /> Deleting...</> : <><Trash2 size={12} /> Delete Rating</>}
          </button>
        </div>
      )}
      {canRate && !myRating && (
        <>
          <p className="text-xs text-gray-500 mb-2">Rate this profile</p>
          <div className="flex items-center gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((number) => (
              <button key={number} type="button" onMouseEnter={() => setHover(number)} onMouseLeave={() => setHover(0)} onClick={() => setStars(number)} className="p-0.5" aria-label={`${number} star${number > 1 ? 's' : ''}`}>
                <Star size={26} className={number <= display ? 'text-amber-400 fill-amber-400' : 'text-gray-300'} />
              </button>
            ))}
          </div>
          <textarea value={review} onChange={(event) => setReview(event.target.value.slice(0, 500))} rows={2} maxLength={500} placeholder="Write a short review (optional)" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#00A3FF] resize-none mb-2" />
          {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
          <button type="button" onClick={submit} disabled={saving || !stars} className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-[#00A3FF] hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2">
            {saving ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : 'Submit Rating'}
          </button>
        </>
      )}
      {!canRate && <p className="text-xs text-gray-400 italic">You can rate other users' profiles. Sign in to rate.</p>}
    </div>
  );
}
