import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Home as HomeIcon,
  Compass,
  Briefcase,
  Bot,
  User,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Crown,
  LogOut,
  Bell,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import FeedbackModal from '../components/FeedbackModal';

// Desktop-only tabs (sidebar)
const DESKTOP_TABS = [
  { icon: HomeIcon, label: 'Home', path: '/home' },
  { icon: Compass, label: 'Discover', path: '/discover' },
  { icon: Briefcase, label: 'Work', path: '/work' },
  { icon: User, label: 'Profile', path: '/profile' },
  { icon: Bell, label: 'Notifications', path: '/notifications' },
  { icon: Bot, label: 'Nexon AI', path: '/nexon-ai' },
];

// Mobile-only tabs (bottom bar)
const MOBILE_TABS = [
  { icon: HomeIcon, label: 'Home', path: '/home' },
  { icon: Compass, label: 'Discover', path: '/discover' },
  { icon: Briefcase, label: 'Work', path: '/work' },
  { icon: User, label: 'Profile', path: '/profile' },
];

export default function Layout() {
  const { logout, isGuest } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentPath = location.pathname;

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isActive = (path) =>
    currentPath === path || currentPath.startsWith(path + '/');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const guardAuthNavigation = (path) => {
    if (isGuest) {
      navigate('/login', { state: { from: path } });
      return;
    }
    navigate(path);
  };

  const handleTabClick = (path) => {
    if (['/nexon-ai', '/profile', '/notifications'].includes(path)) {
      guardAuthNavigation(path);
    } else {
      navigate(path);
    }
  };

  const openFeedback = () => {
    if (isGuest) navigate('/login', { state: { from: '/feedback' } });
    else setFeedbackOpen(true);
  };

  return (
    <div className="min-h-[100dvh] bg-[#F4F7FE] text-[#0F172A] font-sans flex relative">

      {/* ===================== DESKTOP SIDEBAR ===================== */}
      <aside
        className={`hidden lg:flex flex-col bg-[#031A4A] text-white fixed h-full z-20 border-r border-white/10 shadow-2xl transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'w-[88px]' : 'w-[260px]'
        }`}
      >
        <div
          className={`border-b border-white/10 flex items-center ${
            sidebarCollapsed ? 'justify-center px-2 py-6' : 'justify-between px-6 py-6'
          }`}
        >
          <div
            className={`flex items-center min-w-0 ${sidebarCollapsed ? '' : 'gap-3 cursor-pointer'}`}
            onClick={() => !sidebarCollapsed && navigate('/home')}
          >
            <img
              src="/logo.png"
              alt="Nexora"
              className="w-10 h-10 rounded-full border border-white/20 bg-white object-contain p-0.5 shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-extrabold text-xl tracking-[0.1em] leading-none">
                  NEXORA
                </span>
                <span className="text-[#00A3FF] text-[8px] tracking-[0.3em] font-semibold uppercase mt-1">
                  by Riseup-Tech
                </span>
              </div>
            )}
          </div>

          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:bg-white/10 hover:text-white transition shrink-0"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <nav className={`flex-1 py-4 space-y-2 ${sidebarCollapsed ? 'px-2' : 'px-4'}`}>
          {DESKTOP_TABS.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.label}
                onClick={() => handleTabClick(item.path)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center rounded-xl transition-all ${
                  sidebarCollapsed ? 'justify-center px-0 py-3' : 'gap-4 px-4 py-3'
                } ${
                  active
                    ? 'bg-gradient-to-r from-[#0055FF] to-[#00A3FF] text-white shadow-lg shadow-blue-500/30'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon size={20} className="shrink-0" />
                {!sidebarCollapsed && (
                  <span className={`text-sm ${active ? 'font-bold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}

          <button
            onClick={openFeedback}
            title={sidebarCollapsed ? 'Feedback' : undefined}
            className={`w-full flex items-center rounded-xl text-[#00A3FF] bg-white/5 border border-white/10 hover:bg-white/10 transition ${
              sidebarCollapsed ? 'justify-center px-0 py-3' : 'gap-4 px-4 py-3'
            }`}
          >
            <MessageSquarePlus size={20} className="shrink-0" />
            {!sidebarCollapsed && <span className="text-sm font-bold">Feedback</span>}
          </button>
        </nav>

        <div className={`mb-4 ${sidebarCollapsed ? 'px-2' : 'p-4'}`}>
          {sidebarCollapsed ? (
            <button
              onClick={() => guardAuthNavigation('/premium')}
              title="Go Premium"
              className="w-full flex items-center justify-center bg-gradient-to-br from-[#0055FF] to-[#00A3FF] rounded-2xl py-4 text-yellow-300 hover:brightness-110 transition"
            >
              <Crown size={22} />
            </button>
          ) : (
            <div className="bg-gradient-to-br from-[#0055FF] to-[#00A3FF] rounded-2xl p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-white/20 rounded-full blur-xl -mr-5 -mt-5" />
              <Crown className="text-yellow-300 mb-3" size={24} />
              <h3 className="text-white font-extrabold text-lg mb-1">Go Premium</h3>
              <p className="text-blue-100 text-[10px] mb-4 leading-tight">
                Unlock exclusive features and endless opportunities.
              </p>
              <button
                onClick={() => guardAuthNavigation('/premium')}
                className="w-full bg-white text-[#031A4A] font-bold text-xs py-3 rounded-lg hover:bg-gray-100 transition-all active:scale-95"
              >
                Upgrade Now
              </button>
            </div>
          )}
        </div>

        <div className={`border-t border-white/10 ${sidebarCollapsed ? 'p-2' : 'p-4'}`}>
          <button
            onClick={isGuest ? () => navigate('/login') : handleLogout}
            title={sidebarCollapsed ? (isGuest ? 'Log In' : 'Log Out') : undefined}
            className={`w-full flex items-center text-red-400 hover:bg-red-500/10 rounded-xl transition ${
              sidebarCollapsed ? 'justify-center px-0 py-3' : 'gap-3 px-4 py-3'
            }`}
          >
            <LogOut size={20} className="shrink-0" />
            {!sidebarCollapsed && (
              <span className="text-sm font-bold">{isGuest ? 'Log In' : 'Log Out'}</span>
            )}
          </button>
        </div>
      </aside>

      {/* ===================== MAIN CONTENT ===================== */}
      <main
        className={`flex-1 w-full relative pb-32 lg:pb-0 transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'lg:ml-[88px]' : 'lg:ml-[260px]'
        }`}
      >
        <Outlet />
      </main>

      {/* ===================== MOBILE BOTTOM TAB BAR ===================== */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none">
        <nav
          className="pointer-events-auto mx-3 mb-[max(env(safe-area-inset-bottom),12px)] flex items-center justify-around rounded-2xl border border-white/60 px-1.5 py-1.5"
          style={{
            background: 'rgba(255,255,255,0.88)',
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
            boxShadow:
              '0 8px 32px rgba(3,26,74,0.14), 0 2px 8px rgba(3,26,74,0.06), inset 0 1px 0 rgba(255,255,255,0.8)',
          }}
        >
          {MOBILE_TABS.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.label}
                onClick={() => handleTabClick(item.path)}
                className="relative flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl active:scale-95 transition-transform"
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
              >
                {active && (
                  <motion.span
                    layoutId="mobileTabActive"
                    className="absolute inset-x-1 inset-y-0 rounded-xl"
                    style={{
                      background: 'linear-gradient(135deg, #0055FF 0%, #00A3FF 100%)',
                      boxShadow: '0 4px 12px rgba(0,85,255,0.35)',
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span
                  className="relative z-10 flex flex-col items-center gap-0.5"
                  style={{ color: active ? '#ffffff' : '#64748B' }}
                >
                  <item.icon size={19} strokeWidth={active ? 2.6 : 2} />
                  <span
                    className={`text-[8.5px] tracking-wide ${
                      active ? 'font-bold' : 'font-semibold'
                    }`}
                  >
                    {item.label}
                  </span>
                </span>
              </button>
            );
          })}

          {/* Feedback as a direct tab */}
          <button
            onClick={openFeedback}
            className="relative flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl active:scale-95 transition-transform"
            aria-label="Feedback"
          >
            <span className="flex flex-col items-center gap-0.5 text-[#64748B]">
              <MessageSquarePlus size={19} strokeWidth={2} />
              <span className="text-[8.5px] tracking-wide font-semibold">Feedback</span>
            </span>
          </button>
        </nav>
      </div>

      {/* Feedback modal — rendered once at root */}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
}