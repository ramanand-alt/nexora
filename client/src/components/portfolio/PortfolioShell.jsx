import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

const NAV = [
  { label: 'Home', to: '' },
  { label: 'About', to: 'about' },
  { label: 'Projects', to: 'projects' },
  { label: 'Blog', to: 'blog' },
  { label: 'Contact', to: 'contact' },
];
const CURRENT_YEAR = new Date().getFullYear();

export default function PortfolioShell({ basePath = '' }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const base = basePath.replace(/\/$/, '');
  const href = (to) => to ? `${base}/${to}` : (base || '/');

  return (
    <div className="min-h-screen bg-[#0A0E27] text-white">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#0A0E27]/90 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to={href('')} className="text-lg font-black">Portfolio</Link>
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.label}
                to={href(item.to)}
                end={!item.to}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-lg text-sm font-bold ${
                    isActive ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <button
            onClick={() => setMenuOpen((open) => !open)}
            className="md:hidden p-2 rounded-lg bg-white/5"
            aria-label="Menu"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {menuOpen && (
          <nav className="md:hidden px-4 pb-3 flex flex-col gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.label}
                to={href(item.to)}
                end={!item.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-2.5 rounded-lg text-sm font-bold ${
                    isActive ? 'bg-white/10 text-white' : 'text-gray-400'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main className="min-h-[80vh]"><Outlet /></main>
      <footer className="border-t border-white/10 py-8 text-center text-xs text-gray-500">
        <p>© {CURRENT_YEAR} — Powered by <b className="text-white">Nexora</b></p>
      </footer>
    </div>
  );
}
