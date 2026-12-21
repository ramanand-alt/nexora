import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, X } from 'lucide-react';
import { api } from '../../lib/api';
import { profileUrl } from '../../lib/profileUrl';

export default function PostLikersModal({ postId, onClose, token }) {
  const navigate = useNavigate();
  const [likers, setLikers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getPostLikers(postId, token)
      .then((result) => setLikers(result || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [postId, token]);

  return (
    <div className="fixed inset-0 z-[400] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4" onClick={onClose}>
      <div onClick={(event) => event.stopPropagation()} className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[70vh] flex flex-col mb-[calc(72px+env(safe-area-inset-bottom))] sm:mb-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-900">Liked by</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto flex-1 p-2 pb-[env(safe-area-inset-bottom)]">
          {loading ? (
            <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-gray-400" size={20} /></div>
          ) : likers.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">No likes yet.</p>
          ) : likers.map((liker) => (
            <button
              type="button"
              key={liker._id}
              onClick={() => { onClose(); navigate(profileUrl(liker)); }}
              className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 text-left"
            >
              <img src={liker.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(liker.name)}`} alt="" className="w-10 h-10 rounded-full border border-gray-200" />
              <div className="min-w-0"><p className="text-sm font-bold text-gray-900 truncate">{liker.name}</p><p className="text-[10px] text-gray-500 truncate">{liker.occupation || 'Member'}</p></div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
