import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, Award, Briefcase, Code2, Download, FileText, FolderGit2,
  Loader2, Mail, MapPin, Sparkles, Star,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function PortfolioHome({ slug, basePath = '' }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleIndex, setRoleIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const base = basePath.replace(/\/$/, '');
  const href = (to) => to ? `${base}/${to}` : (base || '/');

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

  useEffect(() => {
    const roles = data?.portfolio?.typingRoles || [];
    if (!roles.length) return;
    let index = 0;
    let deleting = false;
    const timer = setInterval(() => {
      const role = roles[roleIndex] || '';
      if (!deleting) {
        index += 1;
        setTyped(role.slice(0, index));
        if (index >= role.length) {
          deleting = true;
        }
      } else {
        index -= 1;
        setTyped(role.slice(0, index));
        if (index <= 0) {
          deleting = false;
          setRoleIndex((current) => (current + 1) % roles.length);
        }
      }
    }, 70);
    return () => clearInterval(timer);
  }, [data, roleIndex]);

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;
  }
  if (!data) return <p className="text-center py-20 text-gray-400">Portfolio not found</p>;

  const { portfolio, user } = data;
  const accent = portfolio.accentColor || '#00A3FF';
  const projects = (portfolio.projects || []).filter((project) => project.featured);
  const featured = (projects.length ? projects : portfolio.projects || []).slice(0, 3);
  const posts = (portfolio.posts || [])
    .filter((post) => post.published && (!post.scheduledAt || new Date(post.scheduledAt) <= new Date()))
    .slice(0, 2);
  const profileSkills = (user.skills || []).map((name) => ({ name, level: 80 }));
  const skillGroups = portfolio.skills?.length
    ? portfolio.skills
    : profileSkills.length ? [{ category: 'Skills', items: profileSkills }] : [];

  const hire = () => {
    const email = portfolio.hireMeEmail || portfolio.contactEmail;
    if (email) window.location.href = `mailto:${email}`;
    else navigate(href('contact'));
  };
  const downloadCv = async () => {
    await api.trackCvDownload(slug).catch(() => {});
    if (portfolio.cvUrl) window.open(portfolio.cvUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div>
      <section className="relative overflow-hidden px-4 sm:px-6 pt-16 pb-20">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full blur-[140px] opacity-25" style={{ background: accent }} />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          {(portfolio.avatarUrl || user.profileImageUrl) && (
            <img src={portfolio.avatarUrl || user.profileImageUrl} alt={user.name}
              className="w-32 h-32 rounded-full mx-auto mb-6 border-4 object-cover"
              style={{ borderColor: `${accent}66` }} />
          )}
          <h1 className="text-4xl md:text-6xl font-black mb-3">{user.name}</h1>
          {portfolio.headline && <p className="text-xl md:text-2xl font-bold mb-2" style={{ color: accent }}>{portfolio.headline}</p>}
          {portfolio.typingRoles?.length > 0 && (
            <p className="text-lg font-semibold h-7">I'm a <span style={{ color: accent }}>{typed}</span><span className="animate-pulse">|</span></p>
          )}
          {portfolio.tagline && <p className="text-base text-gray-400 max-w-2xl mx-auto mt-3">{portfolio.tagline}</p>}
          {portfolio.location && <p className="text-sm text-gray-400 flex justify-center gap-1 mt-4"><MapPin size={14} /> {portfolio.location}</p>}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {portfolio.hireMeEnabled !== false && (
              <button onClick={hire} className="px-6 py-3 rounded-xl font-bold text-sm text-white" style={{ background: accent }}>
                <Mail size={16} className="inline mr-1" /> Hire Me
              </button>
            )}
            {portfolio.cvUrl && (
              <button onClick={downloadCv} className="px-6 py-3 rounded-xl font-bold text-sm border border-white/20 bg-white/10">
                <Download size={16} className="inline mr-1" /> {portfolio.resumeLabel || 'Download CV'}
              </button>
            )}
            <Link to={href('contact')} className="px-6 py-3 rounded-xl font-bold text-sm border border-white/20 bg-white/10">Contact</Link>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-8 border-y border-white/5">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat icon={FolderGit2} label="Projects" count={(portfolio.projects || []).length} to={href('projects')} accent={accent} />
          <Stat icon={FileText} label="Blog Posts" count={posts.length} to={href('blog')} accent={accent} />
          <Stat icon={Code2} label="Skills" count={(portfolio.skills || []).reduce((sum, group) => sum + (group.items?.length || 0), 0)} to={href('about')} accent={accent} />
          <Stat icon={Briefcase} label="Experience" count={(user.experiences || []).length} to={href('about')} accent={accent} />
        </div>
      </section>

      {(portfolio.about || portfolio.careerObjective || skillGroups.length > 0) && (
        <section className="px-4 sm:px-6 py-16">
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-6">
            {(portfolio.about || portfolio.careerObjective) && (
              <div className="rounded-2xl p-6 bg-white/5 border border-white/10">
                <h2 className="text-2xl font-bold mb-4">About</h2>
                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {portfolio.about || user.bio}
                </p>
                {portfolio.careerObjective && (
                  <p className="text-sm text-gray-400 mt-4">{portfolio.careerObjective}</p>
                )}
              </div>
            )}
            {skillGroups.length > 0 && (
              <div className="rounded-2xl p-6 bg-white/5 border border-white/10">
                <h2 className="text-2xl font-bold mb-4">Skills</h2>
                <div className="space-y-3">
                  {skillGroups.flatMap((group) => group.items || []).slice(0, 12).map((skill, index) => (
                    <div key={`${skill.name}-${index}`}>
                      <div className="flex justify-between text-xs mb-1">
                        <span>{skill.name}</span><span>{skill.level}%</span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${skill.level}%`, background: accent }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {(portfolio.services?.length > 0 || portfolio.certificates?.length > 0) && (
        <section className="px-4 sm:px-6 py-16 border-t border-white/5">
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-6">
            {portfolio.services?.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-5">Services</h2>
                <div className="space-y-3">
                  {portfolio.services.map((service) => (
                    <div key={service._id} className="rounded-2xl p-5 bg-white/5 border border-white/10">
                      <h3 className="font-bold">{service.icon || '◆'} {service.title}</h3>
                      <p className="text-sm text-gray-400 mt-2">{service.description}</p>
                      {service.priceRange && <p className="text-xs mt-3" style={{ color: accent }}>{service.priceRange}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(user.educations?.length > 0 || user.experiences?.length > 0) && (
              <section className="px-4 sm:px-6 py-16 border-t border-white/5">
                <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-6">
                  {user.educations?.length > 0 && (
                    <div>
                      <h2 className="text-2xl font-bold mb-5">Education</h2>
                      <div className="space-y-3">
                        {user.educations.map((item, index) => (
                          <div key={index} className="rounded-2xl p-5 bg-white/5 border border-white/10">
                            <h3 className="font-bold">{item.level} · {item.institution}</h3>
                            <p className="text-sm text-gray-400">{item.field} · {item.startYear}–{item.currentlyStudying ? 'Present' : item.endYear}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {user.experiences?.length > 0 && (
                    <div>
                      <h2 className="text-2xl font-bold mb-5">Experience</h2>
                      <div className="space-y-3">
                        {user.experiences.map((item, index) => (
                          <div key={index} className="rounded-2xl p-5 bg-white/5 border border-white/10">
                            <h3 className="font-bold">{item.title}</h3>
                            <p className="text-sm text-gray-400">{item.company}{item.location ? ` · ${item.location}` : ''}</p>
                            {item.description && <p className="text-sm text-gray-300 mt-2">{item.description}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}
            {portfolio.certificates?.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-5">Certificates</h2>
                <div className="space-y-3">
                  {portfolio.certificates.map((certificate) => (
                    <div key={certificate._id} className="rounded-2xl p-5 bg-white/5 border border-white/10">
                      <Award size={18} style={{ color: accent }} />
                      <h3 className="font-bold mt-2">{certificate.title}</h3>
                      <p className="text-sm text-gray-400">{certificate.issuer} · {certificate.issueDate}</p>
                      {certificate.verifyUrl && (
                        <a href={certificate.verifyUrl} target="_blank" rel="noreferrer" className="text-xs font-bold mt-2 inline-block" style={{ color: accent }}>Verify certificate</a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {(data.reviews || []).length > 0 && (
        <section className="px-4 sm:px-6 py-16 border-t border-white/5">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold">User Reviews</h2>
                <p className="text-xs text-gray-400 mt-1">
                  {data.reviewSummary?.average || 0}/5 from {data.reviewSummary?.count || 0} reviews
                </p>
              </div>
              <Star size={22} style={{ color: accent }} />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {data.reviews.slice(0, 6).map((review) => (
                <div key={review._id} className="rounded-2xl p-5 bg-white/5 border border-white/10">
                  <div className="flex items-center gap-3 mb-3">
                    {review.rater?.profileImageUrl && (
                      <img src={review.rater.profileImageUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
                    )}
                    <div>
                      <p className="text-sm font-bold">{review.rater?.name}</p>
                      <p className="text-[10px] text-gray-400">{review.stars}/5 stars</p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-300">{review.review}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="px-4 sm:px-6 py-16">
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-between items-end mb-8">
              <h2 className="text-2xl md:text-3xl font-bold">Featured Projects</h2>
              <Link to={href('projects')} className="text-sm font-bold" style={{ color: accent }}>View all <ArrowRight size={14} className="inline" /></Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {featured.map((project) => (
                <Link key={project._id} to={href('projects')} className="rounded-2xl overflow-hidden bg-white/5 border border-white/10">
                  {project.imageUrl
                    ? <img src={project.imageUrl} alt="" className="w-full h-40 object-cover" />
                    : <div className="h-40 flex items-center justify-center" style={{ background: `${accent}22` }}><FolderGit2 size={32} /></div>}
                  <div className="p-4">
                    <h3 className="text-sm font-bold">{project.title}</h3>
                    <p className="text-xs text-gray-400 line-clamp-2">{project.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {posts.length > 0 && (
        <section className="px-4 sm:px-6 py-16 border-t border-white/5">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold mb-6">Latest from the Blog</h2>
            {posts.map((post) => (
              <Link key={post._id} to={`${href('blog')}/${post.slug}`} className="block rounded-2xl p-5 mb-3 bg-white/5 border border-white/10">
                <h3 className="font-bold">{post.title}</h3>
                <p className="text-xs text-gray-400 mt-1">{post.excerpt}</p>
                <Sparkles size={14} className="mt-3" style={{ color: accent }} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {(portfolio.socialLinks || []).length > 0 && (
        <section className="px-4 sm:px-6 py-16 border-t border-white/5">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-2xl font-bold mb-5">Find Me Online</h2>
            <div className="flex flex-wrap justify-center gap-3">
              {portfolio.socialLinks.map((link, index) => (
                <a key={`${link.platform}-${index}`} href={link.url} target="_blank" rel="noreferrer"
                  className="px-5 py-2.5 rounded-xl text-sm font-bold"
                  style={{ background: `${accent}22`, color: accent }}>
                  {link.platform}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, count, to, accent }) {
  return (
    <Link to={to} className="rounded-2xl p-4 bg-white/5 border border-white/10 text-center">
      <Icon size={20} className="mx-auto mb-2" style={{ color: accent }} />
      <p className="text-2xl font-extrabold">{count}</p>
      <p className="text-[10px] uppercase text-gray-400">{label}</p>
    </Link>
  );
}
