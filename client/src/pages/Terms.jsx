// src/pages/Terms.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { POLICIES } from '../policies';
import {
  FiChevronRight,
  FiChevronLeft,
  FiMenu,
  FiX,
  FiShield,
} from 'react-icons/fi';

/* ------------------------------------------------------------------ */
/* Safe icon renderer — always visible, with fallback                 */
/* ------------------------------------------------------------------ */
function PolicyIcon({ icon: Icon, size = 20, color = '#00A3FF', className = '' }) {
  if (!Icon) {
    return (
      <span
        style={{ width: size, height: size, fontSize: size * 0.7 }}
        className={`inline-flex items-center justify-center rounded bg-red-100 text-red-600 font-bold ${className}`}
        title="Icon missing"
      >
        ?
      </span>
    );
  }
  return (
    <Icon
      size={size}
      color={color}
      className={className}
      style={{ display: 'block', flexShrink: 0 }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                               */
/* ------------------------------------------------------------------ */
function PolicyCard({ policy, onClick }) {
  return (
    <button
      onClick={onClick}
      className="group relative text-left bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-[#00A3FF]/60 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#00A3FF] focus:ring-offset-2 overflow-hidden"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#00A3FF] via-[#5AC8FA] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="flex items-start justify-between">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00A3FF]/10 to-[#5AC8FA]/10 flex items-center justify-center">
          <PolicyIcon icon={policy.icon} size={24} color="#00A3FF" />
        </div>
        <span className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold pt-1">
          Policy
        </span>
      </div>

      <h2 className="mt-4 text-lg font-semibold text-gray-900 group-hover:text-[#00A3FF] transition-colors">
        {policy.title}
      </h2>
      <p className="mt-2 text-sm text-gray-600 leading-relaxed line-clamp-3">{policy.short}</p>

      <span className="mt-4 inline-flex items-center text-sm font-medium text-[#00A3FF]">
        Read policy
        <FiChevronRight className="ml-1 w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Index page                                                         */
/* ------------------------------------------------------------------ */
function PoliciesIndex() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 pt-14 pb-12 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#00A3FF]/10 text-[#0077CC] text-xs font-semibold px-3 py-1 mb-5">
            <FiShield className="w-4 h-4" color="#0077CC" />
            Trust &amp; Transparency
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900">
            Legal &amp; Policies
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-gray-600 text-base sm:text-lg">
            Everything you need to know about how Nexora works, your rights, and our commitments to
            keeping the platform safe.
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Operated by Riseup-Tech Software Company. · Nepal
          </p>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {POLICIES.map((policy) => (
            <PolicyCard
              key={policy.slug}
              policy={policy}
              onClick={() => navigate(`/UserGuide/${policy.slug}`)}
            />
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Have a question?</h3>
            <p className="text-sm text-gray-600 mt-1">
              Our team can help with privacy, safety, or account questions.
            </p>
          </div>
          <a
            href="mailto:mail@riseuptech.com.np"
            className="inline-flex items-center justify-center rounded-xl bg-[#00A3FF] text-white text-sm font-semibold px-5 py-2.5 hover:bg-[#0090E6] transition-colors"
          >
            Contact us
          </a>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Detail page                                                        */
/* ------------------------------------------------------------------ */
function PolicyDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activePolicy = useMemo(() => POLICIES.find((p) => p.slug === slug), [slug]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  if (!activePolicy) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Policy not found</h1>
          <button
            onClick={() => navigate('/UserGuide')}
            className="text-[#00A3FF] hover:underline font-medium"
          >
            ← Back to all policies
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-7xl mx-auto px-4 py-6 lg:py-10">
        <div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-8">

          {/* Desktop sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <Link
                to="/UserGuide"
                className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-[#00A3FF] mb-4"
              >
                <FiChevronLeft className="w-4 h-4 mr-1" />
                All policies
              </Link>
              <div className="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
                <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  Legal Documents
                </p>
                <nav className="flex flex-col">
                  {POLICIES.map((p) => {
                    const active = p.slug === slug;
                    return (
                      <button
                        key={p.slug}
                        onClick={() => navigate(`/UserGuide/${p.slug}`)}
                        className={`group w-full flex items-start gap-3 text-left rounded-xl px-3 py-2.5 transition-colors ${
                          active ? 'bg-[#00A3FF]/10' : 'hover:bg-gray-50'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">
                          <PolicyIcon
                            icon={p.icon}
                            size={18}
                            color={active ? '#00A3FF' : '#6B7280'}
                          />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span
                            className={`block text-sm font-medium transition-colors ${
                              active
                                ? 'text-[#0077CC]'
                                : 'text-gray-800 group-hover:text-[#00A3FF]'
                            }`}
                          >
                            {p.title}
                          </span>
                          <span className="block text-xs text-gray-500 truncate">{p.short}</span>
                        </span>
                        {active && (
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#00A3FF] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 text-sm">
                <p className="font-semibold text-gray-900">Need help?</p>
                <p className="text-gray-600 mt-1 text-xs leading-relaxed">
                  Email us and we'll respond as soon as possible.
                </p>
                <a
                  href="mailto:mail@riseuptech.com.np"
                  className="mt-3 inline-block text-[#00A3FF] hover:underline font-medium text-xs"
                >
                  mail@riseuptech.com.np
                </a>
              </div>
            </div>
          </aside>

          {/* Content column */}
          <main className="min-w-0">
            {/* Mobile top bar */}
            <div className="lg:hidden mb-4 flex items-center justify-between gap-3">
              <Link
                to="/UserGuide"
                className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-[#00A3FF]"
              >
                <FiChevronLeft className="w-4 h-4 mr-1" />
                All policies
              </Link>
              <button
                onClick={() => setMobileOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 shadow-sm active:scale-95 transition-transform"
              >
                <FiMenu className="w-4 h-4" />
                <span className="max-w-[140px] truncate">{activePolicy.title}</span>
              </button>
            </div>

            <article className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              {/* Article header */}
              <div className="relative bg-gradient-to-r from-[#00A3FF]/10 via-[#5AC8FA]/10 to-transparent px-6 sm:px-8 pt-8 pb-6 border-b border-gray-100">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center shrink-0">
                    <PolicyIcon icon={activePolicy.icon} size={28} color="#00A3FF" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight">
                      {activePolicy.title}
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      Nexora · Riseup-Tech Software Company.
                    </p>
                  </div>
                </div>
              </div>

              {/* Article body */}
              <div
                className="px-5 sm:px-8 py-6 sm:py-8 text-gray-700 text-[15px] leading-relaxed
                  [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-gray-900 [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:scroll-mt-24
                  [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-gray-900 [&_h3]:mt-6 [&_h3]:mb-2
                  [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ul]:space-y-1
                  [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3 [&_ol]:space-y-1
                  [&_a]:text-[#00A3FF] [&_a]:hover:underline
                  [&_strong]:font-semibold [&_strong]:text-gray-900"
              >
                {activePolicy.content}
              </div>

              {/* Footer */}
              <div className="px-5 sm:px-8 py-5 border-t border-gray-100 bg-gray-50/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <a
                  href="mailto:mail@riseuptech.com.np"
                  className="text-sm text-[#00A3FF] hover:underline font-medium"
                >
                  mail@riseuptech.com.np
                </a>
                <button
                  onClick={() => navigate('/UserGuide')}
                  className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  View all policies
                  <FiChevronRight className="w-4 h-4 ml-1" />
                </button>
              </div>
            </article>

            <PolicyPrevNext slug={slug} navigate={navigate} />
          </main>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[85%] max-w-sm bg-white shadow-2xl flex flex-col animate-[slideIn_.2s_ease-out]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <p className="font-semibold text-gray-900">Legal Documents</p>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg hover:bg-gray-100"
                aria-label="Close"
              >
                <FiX className="w-5 h-5 text-gray-700" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {POLICIES.map((p) => {
                const active = p.slug === slug;
                return (
                  <button
                    key={p.slug}
                    onClick={() => {
                      navigate(`/UserGuide/${p.slug}`);
                      setMobileOpen(false);
                    }}
                    className={`group w-full flex items-start gap-3 text-left rounded-xl px-3 py-3 transition-colors ${
                      active ? 'bg-[#00A3FF]/10' : 'hover:bg-gray-50'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">
                      <PolicyIcon
                        icon={p.icon}
                        size={18}
                        color={active ? '#00A3FF' : '#6B7280'}
                      />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span
                        className={`block text-sm font-medium ${
                          active ? 'text-[#0077CC]' : 'text-gray-800 group-hover:text-[#00A3FF]'
                        }`}
                      >
                        {p.title}
                      </span>
                      <span className="block text-xs text-gray-500 truncate">{p.short}</span>
                    </span>
                    {active && <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#00A3FF]" />}
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-gray-200">
              <a
                href="mailto:mail@riseuptech.com.np"
                className="block text-center rounded-xl bg-[#00A3FF] text-white text-sm font-semibold py-2.5 hover:bg-[#0090E6] transition-colors"
              >
                Contact support
              </a>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(-100%); }
          to   { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Prev / Next                                                        */
/* ------------------------------------------------------------------ */
function PolicyPrevNext({ slug, navigate }) {
  const idx = POLICIES.findIndex((p) => p.slug === slug);
  const prev = POLICIES[idx - 1];
  const next = POLICIES[idx + 1];

  if (!prev && !next) return null;

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {prev ? (
        <button
          onClick={() => navigate(`/UserGuide/${prev.slug}`)}
          className="group text-left rounded-2xl border border-gray-200 bg-white p-4 hover:border-[#00A3FF]/60 hover:shadow-sm transition-all"
        >
          <span className="flex items-center text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
            <FiChevronLeft className="w-3 h-3 mr-1" /> Previous
          </span>
          <span className="block text-sm font-semibold text-gray-900 group-hover:text-[#00A3FF] transition-colors">
            {prev.title}
          </span>
        </button>
      ) : (
        <div className="hidden sm:block" />
      )}

      {next ? (
        <button
          onClick={() => navigate(`/UserGuide/${next.slug}`)}
          className="group text-right rounded-2xl border border-gray-200 bg-white p-4 hover:border-[#00A3FF]/60 hover:shadow-sm transition-all sm:col-start-2"
        >
          <span className="flex items-center justify-end text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
            Next <FiChevronRight className="w-3 h-3 ml-1" />
          </span>
          <span className="block text-sm font-semibold text-gray-900 group-hover:text-[#00A3FF] transition-colors">
            {next.title}
          </span>
        </button>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main export                                                        */
/* ------------------------------------------------------------------ */
export default function Terms() {
  const { slug } = useParams();
  return slug ? <PolicyDetail /> : <PoliciesIndex />;
}