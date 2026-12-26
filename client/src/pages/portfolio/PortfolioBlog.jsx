import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';

export default function PortfolioBlog({ slug, basePath = '' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const base = basePath.replace(/\/$/, '');
  useEffect(() => {
    let cancelled = false;
    api.getPublicPortfolio(slug)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) console.error('Failed to load portfolio:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;
  if (!data) return <p className="text-center py-20 text-gray-400">Portfolio not found</p>;
  const { portfolio } = data;
  const accent = portfolio.accentColor || '#00A3FF';
  const posts = (portfolio.posts || [])
    .filter((post) => post.published && (!post.scheduledAt || new Date(post.scheduledAt) <= new Date()))
    .sort((a, b) => new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-black mb-8">Blog</h1>
      <div className="space-y-4">
        {posts.map((post) => (
          <Link key={post._id} to={`${base}/blog/${post.slug}`} className="block rounded-2xl p-5 bg-white/5 border border-white/10">
            {post.featuredImageUrl || post.coverImageUrl
              ? <img src={post.featuredImageUrl || post.coverImageUrl} alt="" className="w-full h-52 object-cover rounded-xl mb-4" />
              : null}
            <h2 className="text-xl font-bold">{post.title}</h2>
            <p className="text-sm text-gray-400 mt-2">{post.excerpt}</p>
            <div className="flex items-center gap-2 mt-3 text-xs text-gray-500">
              <Sparkles size={14} style={{ color: accent }} />
              {new Date(post.publishedAt || post.createdAt).toLocaleDateString()} · {post.views || 0} views
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
