import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { api } from '../../lib/api';

export default function PortfolioBlogPost({ slug }) {
  const { postSlug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.getPublicPortfolioPost(slug, postSlug)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) console.error('Failed to load blog post:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, postSlug]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;
  if (!data) return <p className="text-center py-20 text-gray-400">Post not found</p>;
  const { post, author } = data;
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      {(post.featuredImageUrl || post.coverImageUrl) && (
        <img src={post.featuredImageUrl || post.coverImageUrl} alt="" className="w-full max-h-[420px] object-cover rounded-3xl mb-8" />
      )}
      <h1 className="text-3xl md:text-5xl font-black mb-4">{post.title}</h1>
      <p className="text-sm text-gray-400 mb-8">
        By {author?.name || 'Author'} · {new Date(post.publishedAt || post.createdAt).toLocaleDateString()}
      </p>
      <div className="prose prose-invert max-w-none text-gray-300" dangerouslySetInnerHTML={{ __html: post.content || '' }} />
    </article>
  );
}
