import { useEffect, useState } from 'react';
import { ExternalLink, FolderGit2, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';

export default function PortfolioProjects({ slug }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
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
  const projects = [...(portfolio.projects || [])].sort((a, b) => Number(b.featured) - Number(a.featured));
  const openProject = async (project) => {
    await api.trackPortfolioProjectView(slug, project._id).catch(() => {});
    if (project.link) window.open(project.link, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-black mb-8">Projects</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => (
          <article key={project._id} className="rounded-2xl overflow-hidden bg-white/5 border border-white/10">
            {project.imageUrl
              ? <img src={project.imageUrl} alt="" className="w-full h-44 object-cover" />
              : <div className="h-44 flex items-center justify-center" style={{ background: `${accent}22` }}><FolderGit2 size={34} /></div>}
            <div className="p-5">
              <h2 className="font-bold text-lg">{project.title}</h2>
              <p className="text-sm text-gray-400 mt-2">{project.description}</p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {(project.tags || []).map((tag) => <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: `${accent}22`, color: accent }}>{tag}</span>)}
              </div>
              <div className="flex gap-3 mt-4">
                {project.link && <button onClick={() => openProject(project)} className="text-sm font-bold" style={{ color: accent }}>View project <ExternalLink size={12} className="inline" /></button>}
                {project.repoUrl && <a href={project.repoUrl} target="_blank" rel="noreferrer" className="text-sm font-bold" style={{ color: accent }}>Repository</a>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
