import { useEffect, useState } from 'react';
import { Award, Briefcase, GraduationCap, Heart, Loader2, Star, Target } from 'lucide-react';
import { api } from '../../lib/api';

export default function PortfolioAbout({ slug }) {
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

  const { portfolio, user } = data;
  const accent = portfolio.accentColor || '#00A3FF';
  const skillGroups = portfolio.skills?.length
    ? portfolio.skills
    : (user.skills || []).map((name) => ({ category: 'Skills', items: [{ name, level: 80 }] }));
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <section className="grid md:grid-cols-3 gap-8 items-center">
        {portfolio.aboutImageUrl && (
          <img src={portfolio.aboutImageUrl} alt={user.name} className="rounded-3xl object-cover w-full aspect-square border-4" style={{ borderColor: `${accent}44` }} />
        )}
        <div className={portfolio.aboutImageUrl ? 'md:col-span-2' : 'md:col-span-3'}>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: accent }}>About Me</p>
          <h1 className="text-3xl md:text-4xl font-black mb-4">{user.name}</h1>
          {portfolio.headline && <p className="text-xl font-bold mb-3" style={{ color: accent }}>{portfolio.headline}</p>}
          <p className="text-base text-gray-300 leading-relaxed whitespace-pre-wrap">{portfolio.about || user.bio}</p>
        </div>
      </section>

      {(portfolio.careerObjective || portfolio.goals?.length) && (
        <section className="grid md:grid-cols-2 gap-4">
          {portfolio.careerObjective && (
            <Card icon={Target} title="Career Objective" accent={accent}>
              <p className="text-sm text-gray-300">{portfolio.careerObjective}</p>
            </Card>
          )}
          {portfolio.goals?.length > 0 && (
            <Card icon={Star} title="Goals" accent={accent}>
              <ul className="space-y-1.5 text-sm text-gray-300">
                {portfolio.goals.map((goal, index) => <li key={index}>• {goal}</li>)}
              </ul>
            </Card>
          )}
        </section>
      )}

      {portfolio.philosophy && (
        <Card icon={Heart} title="Work Philosophy" accent={accent}>
          <p className="text-sm text-gray-300 italic">{portfolio.philosophy}</p>
        </Card>
      )}

      {skillGroups.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-6">Skills & Expertise</h2>
          <div className="space-y-5">
            {skillGroups.map((group, index) => (
              <div key={index}>
                <h3 className="text-sm font-bold mb-3" style={{ color: accent }}>{group.category}</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  {(group.items || []).map((item, itemIndex) => (
                    <div key={itemIndex} className="rounded-xl p-3 bg-white/5 border border-white/10">
                      <div className="flex justify-between text-xs mb-2"><span>{item.name}</span><span>{item.level}%</span></div>
                      <div className="h-2 rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${item.level}%`, background: accent }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {user.educations?.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2"><GraduationCap size={22} /> Education</h2>
          {user.educations.map((item, index) => (
            <div key={index} className="mb-4 border-l-4 pl-4" style={{ borderColor: accent }}>
              <h3 className="font-bold">{item.level} · {item.institution}</h3>
              <p className="text-sm text-gray-400">{item.field} · {item.startYear}–{item.currentlyStudying ? 'Present' : item.endYear}</p>
            </div>
          ))}
        </section>
      )}

      {user.experiences?.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2"><Briefcase size={22} /> Experience</h2>
          {user.experiences.map((item, index) => (
            <div key={index} className="mb-5 border-l-4 pl-4" style={{ borderColor: accent }}>
              <h3 className="font-bold">{item.title}</h3>
              <p className="text-sm text-gray-400">{item.company}{item.location ? ` · ${item.location}` : ''}</p>
              {item.description && <p className="text-sm text-gray-300 mt-2">{item.description}</p>}
            </div>
          ))}
        </section>
      )}

      {portfolio.certificates?.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2"><Award size={22} /> Certificates</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {portfolio.certificates.map((item) => (
              <div key={item._id} className="rounded-2xl p-5 bg-white/5 border border-white/10">
                <h3 className="font-bold">{item.title}</h3>
                <p className="text-sm text-gray-400">{item.issuer} · {item.issueDate}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Card({ icon: Icon, title, accent, children }) {
  return (
    <div className="rounded-2xl p-6 bg-white/5 border border-white/10">
      <h2 className="text-base font-bold mb-3 flex items-center gap-2">
        <Icon size={16} style={{ color: accent }} /> {title}
      </h2>
      {children}
    </div>
  );
}
