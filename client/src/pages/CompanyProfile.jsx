import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, MapPin, Users } from 'lucide-react';
import { api } from '../lib/api';
import PostCard from '../components/PostCard';
import { useAuth } from '../context/AuthContext';

export default function CompanyProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [posts, setPosts] = useState([]);

  const load = async () => {
    try { setCompany(await api.getBusinessProfile(id, token)); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [id, token]);

  useEffect(() => {
    if (!id) return;
    api.getBusinessPosts(id, token)
      .then((result) => setPosts(result || []))
      .catch(() => setPosts([]));
  }, [id, token]);

  const toggleFollow = async () => {
    if (!token) return navigate('/login', { state: { from: `/company/${id}` } });
    try {
      const result = await api.toggleBusinessFollow(id, token);
      setCompany((current) => ({ ...current, isFollowing: result.isFollowing }));
    } catch (err) { alert(err.message); }
  };

  if (loading) return <div className="p-12 text-center text-sm text-gray-400">Loading…</div>;
  if (error || !company) return <div className="p-12 text-center text-sm text-red-500">{error || 'Company not found'}</div>;

  return (
    <div className="max-w-3xl mx-auto p-4 py-6">
      <button onClick={() => navigate(-1)} className="mb-4 p-2 rounded-full bg-white shadow"><ArrowLeft size={18} /></button>
      <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <img src={company.logoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(company.brandName)}`} alt="" className="w-20 h-20 rounded-2xl object-cover border border-gray-200" />
          <div className="flex-1 min-w-0"><p className="text-[10px] font-bold uppercase text-[#00A3FF] flex items-center gap-1"><Building2 size={12} /> Verified Company</p><h1 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">{company.brandName || company.legalName}</h1><p className="text-xs text-gray-500 mt-1">{company.businessCategory || 'Business'}</p></div>
          <button onClick={toggleFollow} className={`px-3 py-2 rounded-xl text-xs font-bold ${company.isFollowing ? 'bg-gray-100 text-gray-700' : 'bg-[#00A3FF] text-white'}`}>{company.isFollowing ? 'Following' : 'Follow'}</button>
        </div>
        {company.fullAddress && <p className="mt-5 flex items-center gap-2 text-sm text-gray-600"><MapPin size={16} className="text-[#00A3FF]" />{company.fullAddress}</p>}
        {company.description && <p className="mt-4 text-sm text-gray-700 whitespace-pre-wrap">{company.description}</p>}
        <p className="mt-4 flex items-center gap-2 text-xs text-gray-500"><Users size={15} />{company.followers?.length || 0} followers</p>
      </div>
      <div className="mt-6 space-y-4">
        <h2 className="text-sm font-bold text-gray-900">Posts</h2>
        {posts.length === 0 ? (
          <p className="text-xs text-gray-400">No posts yet.</p>
        ) : posts.map((post) => (
          <PostCard
            key={post._id}
            post={post}
            currentUser={user}
            token={token}
            onUpdate={(updated) =>
              setPosts((current) =>
                current.map((item) => item._id === updated._id ? { ...item, ...updated } : item)
              )
            }
            onDelete={(postId) =>
              setPosts((current) => current.filter((item) => item._id !== postId))
            }
          />
        ))}
      </div>
    </div>
  );
}
