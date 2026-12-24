import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, UserPlus, UserCheck, Users, HeartHandshake } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { profileUrl } from '../lib/profileUrl';
import { getUserAvatar } from '../lib/avatar';
import NameWithBadge from '../components/NameWithBadge';

export default function Network() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const token = localStorage.getItem('nexora_token');

  // Get active tab from URL, default to 'followers'
  const activeTab = searchParams.get('tab') || 'followers';

  const [data, setData] = useState({ followers: [], following: [], companions: [], suggestions: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNetwork = async () => {
      try {
        const res = await api.getNetwork(token);
        setData({
  followers: res.followers || [],
  following: res.following || [],
  companions: res.companions || [],
  suggestions: res.suggestions || [],
});
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchNetwork();
  }, [token]);

  const handleFollowSuggestion = async (id) => {
  try {
    await api.toggleFollow(id, token);
    setData((prev) => ({
      ...prev,
      suggestions: prev.suggestions.filter((s) => s._id !== id),
    }));
    const refreshed = await api.getNetwork(token);
    setData({
      followers: refreshed.followers || [],
      following: refreshed.following || [],
      companions: refreshed.companions || [],
      suggestions: refreshed.suggestions || [],
    });
  } catch {
    alert('Error following user');
  }
};

  const renderUserList = (users, emptyMsg) => {
    if (loading) return <div className="text-center py-10 text-gray-400 text-sm">Loading...</div>;
    if (users.length === 0) return <div className="text-center py-10 text-gray-400 text-sm">{emptyMsg}</div>;

    return users.map((u) => (
      <div key={u._id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer min-w-0" onClick={() => navigate(profileUrl(u))}>
          <img
            src={getUserAvatar(u)}
            alt={u.name}
            className="w-12 h-12 rounded-full bg-gray-50 object-cover shrink-0"
          />
          <div className="min-w-0">
            <NameWithBadge
              name={u.name}
              plan={u.plan}
              className="text-sm font-bold text-gray-900"
            />
            <p className="text-xs text-gray-500 truncate">{u.occupation || 'Member'}</p>
          </div>
        </div>
        <button onClick={() => navigate(profileUrl(u))} className="text-xs font-bold px-4 py-1.5 rounded-full bg-blue-50 text-[#00A3FF] hover:bg-blue-100 transition shrink-0 ml-2">
          View Profile
        </button>
      </div>
    ));
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-20 font-sans">
      {/* Header */}
      <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
        <button onClick={() => navigate(-1)} className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition">
          <ArrowLeft size={20} className="text-gray-700" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">My Network</h1>
      </div>

      {/* Tabs */}
      <div className="flex bg-white border-b border-gray-100">
        {[
          { id: 'followers', label: `Followers (${data.followers.length})` },
          { id: 'following', label: `Following (${data.following.length})` },
          { id: 'companions', label: `Companions (${data.companions.length})` },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setSearchParams({ tab: tab.id })}
            className={`flex-1 py-3 text-sm font-bold text-center border-b-2 transition ${activeTab === tab.id ? 'border-[#00A3FF] text-[#00A3FF]' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="p-4 max-w-2xl mx-auto space-y-3">
        {activeTab === 'followers' && renderUserList(data.followers, "You don't have any followers yet.")}
        {activeTab === 'following' && renderUserList(data.following, "You are not following anyone yet.")}
        
        {activeTab === 'companions' && (
          <>
            {renderUserList(data.companions, "You don't have any Companions yet. Follow your friends back to become Companions!")}
            
            {/* Show Suggestions at the bottom of Companions tab */}
            {data.suggestions.length > 0 && (
              <div className="mt-8">
                <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <UserPlus size={16} className="text-[#00A3FF]" /> Suggested Companions
                </h3>
                <div className="space-y-3">
                  {data.suggestions.map((s) => (
                    <div key={s._id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-3 cursor-pointer min-w-0" onClick={() => navigate(profileUrl(s))}>
                        <img
                          src={getUserAvatar(s)}
                          alt={s.name}
                          className="w-12 h-12 rounded-full bg-gray-50 object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <NameWithBadge
                            name={s.name}
                            plan={s.plan}
                            className="text-sm font-bold text-gray-900"
                          />
                          <p className="text-[10px] text-gray-500 truncate">{s.mutualCount} mutual connections</p>
                        </div>
                      </div>
                      <button onClick={() => handleFollowSuggestion(s._id)} className="text-xs font-bold px-4 py-1.5 rounded-full bg-[#00A3FF] text-white hover:bg-blue-600 transition shrink-0 ml-2">
                        Follow
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}