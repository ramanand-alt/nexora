import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Download,
} from 'lucide-react';
import { api } from '../lib/api';

const CURRENT_YEAR = new Date().getFullYear();
const SECTION_KEYS = [
  'hero', 'about', 'skills', 'education', 'experience', 'projects',
  'services', 'certificates', 'testimonials', 'blog', 'contact', 'social',
];
const FONT_FAMILIES = {
  inter: 'Inter, system-ui, sans-serif',
  poppins: 'Poppins, system-ui, sans-serif',
  dm: 'DM Sans, system-ui, sans-serif',
  space: 'Space Grotesk, system-ui, sans-serif',
};

function sectionConfig(portfolio) {
  if (Array.isArray(portfolio.sections)) {
    return [...portfolio.sections]
      .filter((section) => section.visible !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  return SECTION_KEYS
    .filter((key) => portfolio.sections?.[key] !== false)
    .map((key, order) => ({ key, order, label: key }));
}

function setMeta(name, content) {
  if (!content) return;
  let element = document.querySelector(`meta[name="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute('name', name);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export default function PortfolioView({ slug: slugProp }) {
  const params = useParams();
  const slug = slugProp || params.slug;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    api.getPublicPortfolio(slug)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Portfolio not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!data) return;
    const { portfolio, user } = data;
    document.title = portfolio.seoTitle || `${user.name} — Portfolio`;
    setMeta('description', portfolio.seoDescription || portfolio.tagline || user.bio);
    setMeta('keywords', (portfolio.seoKeywords || []).join(', '));
    setMeta('robots', portfolio.noIndex ? 'noindex,nofollow' : 'index,follow');
    setMeta('og:title', portfolio.seoTitle || `${user.name} — Portfolio`);
    setMeta('og:description', portfolio.seoDescription || portfolio.tagline || user.bio);
    setMeta('og:image', portfolio.ogImageUrl || portfolio.avatarUrl || user.profileImageUrl);
  }, [data]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0E27]">
        <Loader2 className="animate-spin text-[#00A3FF]" size={32} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0E27] p-4">
        <div className="bg-white/5 rounded-3xl p-10 text-center max-w-sm border border-white/10">
          <Globe className="mx-auto text-white/30 mb-4" size={40} />
          <h1 className="text-white text-lg font-bold">Portfolio not found</h1>
          <p className="text-white/50 text-sm mt-1">
            This portfolio doesn't exist or is not public.
          </p>
        </div>
      </div>
    );
  }

  const { portfolio, user, reviews = [] } = data;
  const accent = portfolio.accentColor || '#00A3FF';
  const isLight = ['light', 'minimal'].includes(portfolio.theme);
  const background = {
    gradient: 'bg-gradient-to-br from-[#0A0E27] via-[#0B1120] to-[#0F172A]',
    dark: 'bg-[#0A0E27]',
    ocean: 'bg-gradient-to-br from-[#082F49] via-[#0C4A6E] to-[#075985]',
    sunset: 'bg-gradient-to-br from-[#431407] via-[#7C2D12] to-[#9A3412]',
    light: 'bg-white',
    minimal: 'bg-white',
  }[portfolio.theme] || 'bg-[#0A0E27]';
  const text = isLight ? 'text-gray-900' : 'text-white';
  const subtext = isLight ? 'text-gray-600' : 'text-gray-300';
  const sections = sectionConfig(portfolio);

  return (
    <div
      className={`min-h-screen ${background} ${text}`}
      style={{ fontFamily: FONT_FAMILIES[portfolio.fontFamily] || FONT_FAMILIES.inter }}
    >
      {sections.map((section) => {
        const props = { portfolio, user, reviews, slug, accent, isLight, subtext, section };
        switch (section.key) {
          case 'hero': return <HeroSection key={section.key} {...props} />;
          case 'about': return <AboutSection key={section.key} {...props} />;
          case 'skills': return <SkillsSection key={section.key} {...props} />;
          case 'education': return <EducationSection key={section.key} {...props} />;
          case 'experience': return <ExperienceSection key={section.key} {...props} />;
          case 'projects': return <ProjectsSection key={section.key} {...props} />;
          case 'services': return <ServicesSection key={section.key} {...props} />;
          case 'certificates': return <CertificatesSection key={section.key} {...props} />;
          case 'testimonials': return <ReviewsSection key={section.key} {...props} />;
          case 'blog': return <BlogSection key={section.key} {...props} />;
          case 'contact': return <ContactSection key={section.key} {...props} />;
          case 'social': return <SocialSection key={section.key} {...props} />;
          default: return null;
        }
      })}

      <footer className={`py-8 text-center text-xs ${subtext} border-t ${
        isLight ? 'border-gray-200' : 'border-white/10'
      }`}>
        <p>© {CURRENT_YEAR} {user.name} · Powered by <b>Nexora</b></p>
      </footer>
    </div>
  );
}

function SectionTitle({ label, accent }) {
  return (
    <h2 className="text-2xl font-bold mb-6">
      {label}
      <span className="ml-2 inline-block w-8 h-1 rounded-full align-middle" style={{ background: accent }} />
    </h2>
  );
}

function HeroSection({ portfolio, user, slug, accent, isLight, subtext }) {
  const roles = portfolio.typingRoles || [];
  const [roleIndex, setRoleIndex] = useState(0);
  useEffect(() => {
    if (roles.length < 2) return;
    const timer = setInterval(() => {
      setRoleIndex((index) => (index + 1) % roles.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [roles.length]);

  const downloadCv = async () => {
    await api.trackCvDownload(slug).catch(() => {});
    if (portfolio.cvUrl) window.open(portfolio.cvUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="relative overflow-hidden pt-20 pb-16 px-6">
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full blur-[120px] opacity-30"
          style={{ background: accent }}
        />
      </div>
      <div className="max-w-3xl mx-auto text-center relative z-10">
        {(portfolio.avatarUrl || user.profileImageUrl) && (
          <img
            src={portfolio.avatarUrl || user.profileImageUrl}
            alt={user.name}
            className="w-32 h-32 rounded-full mx-auto mb-6 border-4 object-cover"
            style={{ borderColor: `${accent}66` }}
          />
        )}
        {portfolio.availability && (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full mb-4"
            style={{ background: `${accent}22`, color: accent }}>
            <span className={`w-2 h-2 rounded-full ${
              portfolio.availability === 'available' ? 'bg-emerald-500' : 'bg-amber-500'
            }`} />
            {portfolio.availability === 'available'
              ? 'Available for work'
              : portfolio.availability === 'busy'
                ? 'Currently busy'
                : 'Not available'}
          </span>
        )}
        <h1 className="text-4xl md:text-5xl font-black mb-3">{user.name}</h1>
        <p className="text-xl md:text-2xl font-bold mb-2" style={{ color: accent }}>
          {roles.length ? roles[roleIndex] : portfolio.headline || user.occupation}
        </p>
        {portfolio.tagline && <p className={`text-base ${subtext} max-w-xl mx-auto`}>{portfolio.tagline}</p>}
        {portfolio.location && (
          <p className={`mt-3 text-sm ${subtext} flex items-center justify-center gap-1`}>
            <MapPin size={14} /> {portfolio.location}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {portfolio.hireMeEnabled && (
            <a
              href={`mailto:${portfolio.hireMeEmail || user.email || ''}`}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white"
              style={{ background: accent }}
            >
              Hire Me
            </a>
          )}
          {portfolio.cvUrl && (
            <button onClick={downloadCv}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold border ${
                isLight ? 'border-gray-300' : 'border-white/20'
              }`}>
              <Download size={14} className="inline mr-1" /> {portfolio.resumeLabel || 'Download CV'}
            </button>
          )}
          <a href="#contact" className={`px-5 py-2.5 rounded-xl text-sm font-bold border ${
            isLight ? 'border-gray-300' : 'border-white/20'
          }`}>
            Contact
          </a>
        </div>
      </div>
    </section>
  );
}

function AboutSection({ portfolio, user, accent, subtext, section }) {
  if (!portfolio.about && !user.bio && !portfolio.careerObjective) return null;
  return (
    <section className="px-6 py-12 max-w-3xl mx-auto">
      <SectionTitle label={section.label || 'About'} accent={accent} />
      <p className={`${subtext} leading-relaxed whitespace-pre-wrap`}>{portfolio.about || user.bio}</p>
      {portfolio.careerObjective && <p className={`mt-4 ${subtext}`}>{portfolio.careerObjective}</p>}
      {portfolio.philosophy && <blockquote className="mt-5 border-l-4 pl-4 italic" style={{ borderColor: accent }}>{portfolio.philosophy}</blockquote>}
      {portfolio.interests?.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {portfolio.interests.map((interest) => <span key={interest} className="text-xs px-3 py-1 rounded-full bg-gray-500/10">{interest}</span>)}
        </div>
      )}
    </section>
  );
}

function SkillsSection({ portfolio, user, accent, subtext, section }) {
  const groups = portfolio.skills?.length
    ? portfolio.skills
    : [{ category: 'Skills', items: (user.skills || []).map((name) => ({ name, level: 80 })) }];
  if (!groups.length) return null;
  return (
    <section className="px-6 py-12 max-w-3xl mx-auto">
      <SectionTitle label={section.label || 'Skills'} accent={accent} />
      <div className="space-y-5">
        {groups.map((group, groupIndex) => (
          <div key={`${group.category}-${groupIndex}`}>
            <h3 className="font-bold mb-3">{group.category || 'Skills'}</h3>
            <div className="space-y-3">
              {(group.items || []).map((item, index) => (
                <div key={`${item.name}-${index}`}>
                  <div className="flex justify-between text-xs mb-1"><span>{item.name}</span><span>{item.level}%</span></div>
                  <div className="h-2 rounded-full bg-gray-500/15 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${item.level}%`, background: accent }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {portfolio.softSkills?.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {portfolio.softSkills.map((skill) => <span key={skill} className={`text-xs px-3 py-1 rounded-full ${subtext}`}>{skill}</span>)}
        </div>
      )}
    </section>
  );
}

function EducationSection({ user, accent, subtext, section }) {
  if (!user.educations?.length) return null;
  return (
    <section className="px-6 py-12 max-w-3xl mx-auto">
      <SectionTitle label={section.label || 'Education'} accent={accent} />
      {user.educations.map((item, index) => (
        <div key={index} className="mb-4 border-l-4 pl-4" style={{ borderColor: accent }}>
          <h3 className="font-bold">{item.level} · {item.institution}</h3>
          <p className={`text-sm ${subtext}`}>{item.field} · {item.startYear}–{item.currentlyStudying ? 'Present' : item.endYear}</p>
        </div>
      ))}
    </section>
  );
}

function ExperienceSection({ user, accent, subtext, section }) {
  if (!user.experiences?.length) return null;
  return (
    <section className="px-6 py-12 max-w-3xl mx-auto">
      <SectionTitle label={section.label || 'Experience'} accent={accent} />
      {user.experiences.map((item, index) => (
        <div key={index} className="mb-5 border-l-4 pl-4" style={{ borderColor: accent }}>
          <h3 className="font-bold">{item.title}</h3>
          <p className={`text-sm ${subtext}`}>{item.company}{item.location ? ` · ${item.location}` : ''}</p>
          <p className={`text-xs ${subtext}`}>{item.startDate}–{item.current ? 'Present' : item.endDate}</p>
          {item.description && <p className={`mt-2 text-sm ${subtext}`}>{item.description}</p>}
        </div>
      ))}
    </section>
  );
}

function ProjectsSection({ portfolio, slug, accent, isLight, subtext, section }) {
  if (!portfolio.projects?.length) return null;
  const openProject = async (project) => {
    await api.trackPortfolioProjectView(slug, project._id).catch(() => {});
    if (project.link) window.open(project.link, '_blank', 'noopener,noreferrer');
  };
  return (
    <section className="px-6 py-12 max-w-5xl mx-auto">
      <SectionTitle label={section.label || 'Projects'} accent={accent} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...portfolio.projects].sort((a, b) => Number(b.featured) - Number(a.featured)).map((project) => (
          <article key={project._id} className={`rounded-2xl p-5 border ${isLight ? 'bg-gray-50 border-gray-200' : 'bg-white/5 border-white/10'}`}>
            {project.imageUrl && <img src={project.imageUrl} alt="" className="w-full h-40 object-cover rounded-xl mb-4" />}
            <h3 className="text-lg font-bold mb-2">{project.title}</h3>
            <p className={`text-sm ${subtext} mb-3`}>{project.description}</p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {(project.tags || []).map((tag) => <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: `${accent}22`, color: accent }}>{tag}</span>)}
            </div>
            <div className="flex gap-3">
              {project.link && <button onClick={() => openProject(project)} className="text-sm font-bold" style={{ color: accent }}>View project <ExternalLink size={12} className="inline" /></button>}
              {project.repoUrl && <a href={project.repoUrl} target="_blank" rel="noreferrer" className="text-sm font-bold" style={{ color: accent }}>Repository</a>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ServicesSection({ portfolio, accent, isLight, subtext, section }) {
  if (!portfolio.services?.length) return null;
  return (
    <section className="px-6 py-12 max-w-5xl mx-auto">
      <SectionTitle label={section.label || 'Services'} accent={accent} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {portfolio.services.map((service) => (
          <div key={service._id} className={`rounded-2xl p-5 border ${isLight ? 'bg-gray-50 border-gray-200' : 'bg-white/5 border-white/10'}`}>
            <div className="text-2xl mb-3">{service.icon || '◆'}</div>
            <h3 className="font-bold mb-2">{service.title}</h3>
            <p className={`text-sm ${subtext}`}>{service.description}</p>
            {service.priceRange && <p className="mt-3 text-xs font-bold" style={{ color: accent }}>{service.priceRange}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function CertificatesSection({ portfolio, accent, isLight, subtext, section }) {
  if (!portfolio.certificates?.length) return null;
  return (
    <section className="px-6 py-12 max-w-5xl mx-auto">
      <SectionTitle label={section.label || 'Certificates'} accent={accent} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {portfolio.certificates.map((certificate) => (
          <div key={certificate._id} className={`rounded-2xl p-5 border ${isLight ? 'bg-gray-50 border-gray-200' : 'bg-white/5 border-white/10'}`}>
            <h3 className="font-bold">{certificate.title}</h3>
            <p className={`text-sm ${subtext}`}>{certificate.issuer} · {certificate.issueDate}</p>
            {certificate.verifyUrl && <a href={certificate.verifyUrl} target="_blank" rel="noreferrer" className="text-xs font-bold mt-2 inline-block" style={{ color: accent }}>Verify certificate</a>}
          </div>
        ))}
      </div>
    </section>
  );
}

function ReviewsSection({ reviews, accent, isLight, subtext, section }) {
  if (!reviews.length) return null;
  const label = section.label && section.label !== 'Testimonials'
    ? section.label
    : 'User Reviews';
  return (
    <section className="px-6 py-12 max-w-5xl mx-auto">
      <SectionTitle label={label} accent={accent} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reviews.map((review) => (
          <blockquote key={review._id} className={`rounded-2xl p-5 border ${isLight ? 'bg-gray-50 border-gray-200' : 'bg-white/5 border-white/10'}`}>
            <p className={`text-sm ${subtext}`}>“{review.review}”</p>
            <p className="mt-4 font-bold">{review.rater?.name || 'Nexora user'}</p>
            <p className={`text-xs ${subtext}`}>{review.stars}/5 stars</p>
          </blockquote>
        ))}
      </div>
    </section>
  );
}

function BlogSection({ portfolio, accent, isLight, subtext, section }) {
  if (!portfolio.posts?.length) return null;
  return (
    <section className="px-6 py-12 max-w-5xl mx-auto">
      <SectionTitle label={section.label || 'Blog'} accent={accent} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {portfolio.posts.map((post) => (
          <article key={post._id} className={`rounded-2xl p-5 border ${isLight ? 'bg-gray-50 border-gray-200' : 'bg-white/5 border-white/10'}`}>
            <h3 className="font-bold mb-2">{post.title}</h3>
            <p className={`text-sm ${subtext}`}>{post.excerpt || post.content?.slice(0, 180)}</p>
            {post.tags?.length > 0 && <p className="mt-3 text-xs" style={{ color: accent }}>{post.tags.join(' · ')}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

function ContactSection({ portfolio, user, slug, accent, isLight, subtext, section }) {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setStatus('');
    try {
      const result = await api.submitPortfolioContact(slug, form);
      setStatus(result.message);
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      setStatus(err.message || 'Failed to send');
    } finally {
      setSending(false);
    }
  };
  return (
    <section id="contact" className="px-6 py-12 max-w-3xl mx-auto">
      <SectionTitle label={section.label || 'Contact'} accent={accent} />
      <div className={`rounded-2xl p-6 border ${isLight ? 'bg-gray-50 border-gray-200' : 'bg-white/5 border-white/10'}`}>
        <div className="mb-5 space-y-2">
          {(portfolio.contactEmail || user.email) && <p className={`text-sm ${subtext}`}><Mail size={14} className="inline mr-1" /> {portfolio.contactEmail || user.email}</p>}
          {portfolio.contactPhone && <p className={`text-sm ${subtext}`}>{portfolio.contactPhone}</p>}
          {portfolio.contactAddress && <p className={`text-sm ${subtext}`}>{portfolio.contactAddress}</p>}
        </div>
        <form onSubmit={submit} className="space-y-3">
          <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" className="w-full rounded-xl px-3 py-2.5 text-sm text-gray-900" />
          <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email" className="w-full rounded-xl px-3 py-2.5 text-sm text-gray-900" />
          <textarea required minLength={10} maxLength={3000} rows={4} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Message" className="w-full rounded-xl px-3 py-2.5 text-sm text-gray-900 resize-none" />
          <button disabled={sending} className="w-full py-3 rounded-xl text-sm font-bold text-white" style={{ background: accent }}>
            {sending ? 'Sending...' : 'Send Message'}
          </button>
          {status && <p className={`text-xs ${subtext}`}>{status}</p>}
        </form>
      </div>
    </section>
  );
}

function SocialSection({ portfolio, user, accent, section }) {
  const links = portfolio.socialLinks || [];
  const fallback = [
    user.website && { platform: 'Website', url: user.website },
    user.linkedinUrl && { platform: 'LinkedIn', url: user.linkedinUrl },
    user.githubUrl && { platform: 'GitHub', url: user.githubUrl },
  ].filter(Boolean);
  const allLinks = links.length ? links : fallback;
  if (!allLinks.length) return null;
  return (
    <section className="px-6 py-12 max-w-3xl mx-auto text-center">
      <SectionTitle label={section.label || 'Find me online'} accent={accent} />
      <div className="flex flex-wrap gap-3 justify-center">
        {allLinks.map((link, index) => (
          <a key={`${link.platform}-${index}`} href={link.url} target="_blank" rel="noreferrer"
            className="px-5 py-2.5 rounded-xl font-bold text-sm" style={{ background: `${accent}22`, color: accent }}>
            {link.platform}
          </a>
        ))}
      </div>
    </section>
  );
}
