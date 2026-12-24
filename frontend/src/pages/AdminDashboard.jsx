import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useNavigate, Link, Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, Building2, LogOut, ShieldCheck, ShieldAlert,
  UserCog, MessageSquare, Menu, X, User, DollarSign, Receipt, QrCode, Briefcase,
} from 'lucide-react';

const ITEM_SIZE = 56;
const GAP = 12;
const EDGE_PAD = 12;
const MENU_PAD = 10;

export default function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const role = localStorage.getItem('admin_role') || 'admin';
  const name = localStorage.getItem('admin_name') || 'Admin';
  const isSuperAdmin = role === 'superadmin';

  const [menuOpen, setMenuOpen] = useState(false);
  const [viewportTick, setViewportTick] = useState(0);
  const containerRef = useRef(null);
  const btnRef = useRef(null);
  const [layout, setLayout] = useState({ side: 'up', align: 'center', menuLeft: 0, menuTop: 0 });

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_role');
    localStorage.removeItem('admin_name');
    navigate('/');
  };

  const navItems = [
    { icon: LayoutDashboard, label: 'Overview', path: '/dashboard' },
    { icon: Users, label: 'Users', path: '/dashboard/users' },
    { icon: Building2, label: 'Businesses', path: '/dashboard/businesses' },
    { icon: Briefcase, label: 'Opportunities', path: '/dashboard/opportunities' },
    ...(isSuperAdmin
      ? [{ icon: UserCog, label: 'Admins', path: '/dashboard/admins' }]
      : []),
    { icon: MessageSquare, label: 'Feedback', path: '/dashboard/feedback' },
    { icon: DollarSign, label: 'Pricing', path: '/dashboard/pricing' },
    { icon: Receipt, label: 'Payments', path: '/dashboard/payments' },
    { icon: QrCode, label: 'QR Setup', path: '/dashboard/qr' },
    { icon: User, label: 'Profile', path: '/dashboard/profile' }, // Link to user profile page
  ];

  const isActive = (path) =>
    path === '/dashboard'
      ? location.pathname === '/dashboard'
      : location.pathname.startsWith(path);

  // --- Mobile dock math ---
  const menuCount = navItems.length + 1; // +1 for Logout
  const menuHeight = menuCount * ITEM_SIZE + (menuCount - 1) * GAP;
  const menuWidth = ITEM_SIZE;

  useLayoutEffect(() => {
    if (!menuOpen || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const btnCenterX = rect.left + rect.width / 2;

    const spaceAbove = rect.top - EDGE_PAD;
    const spaceBelow = vh - rect.bottom - EDGE_PAD;
    const need = menuHeight + MENU_PAD;

    let side = 'up';
    if (spaceAbove < need && spaceBelow >= need) side = 'down';
    else if (spaceAbove < need && spaceBelow < need) {
      side = spaceAbove >= spaceBelow ? 'up' : 'down';
    }

    let menuTop = side === 'up'
      ? rect.top - MENU_PAD - menuHeight
      : rect.bottom + MENU_PAD;
    menuTop = Math.max(EDGE_PAD, Math.min(vh - menuHeight - EDGE_PAD, menuTop));

    let menuLeft = btnCenterX - menuWidth / 2;
    menuLeft = Math.max(EDGE_PAD, Math.min(vw - menuWidth - EDGE_PAD, menuLeft));

    let align = 'center';
    if (menuLeft + menuWidth / 2 < btnCenterX - 2) align = 'left';
    else if (menuLeft + menuWidth / 2 > btnCenterX + 2) align = 'right';

    setLayout({ side, align, menuLeft, menuTop });
  }, [menuOpen, menuHeight, viewportTick]);

  useEffect(() => {
    const onResize = () => setViewportTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#F4F7FE] text-[#0F172A] flex relative">

      {/* ============== DESKTOP SIDEBAR ============== */}
      <aside className="hidden lg:flex flex-col w-[260px] bg-[#031A4A] text-white fixed h-full z-20 border-r border-white/10 shadow-2xl">
        <div className="p-6 flex items-center gap-3 border-b border-white/10">
          <img
            src="/logo.png"
            alt="Nexora"
            className="w-10 h-10 rounded-full border border-white/20 bg-white object-contain p-0.5"
          />
          <div>
            <h1 className="font-extrabold text-lg leading-none tracking-[0.05em]">NEXORA</h1>
            <span className="text-[8px] text-[#00A3FF] uppercase tracking-[0.3em] font-semibold">
              {isSuperAdmin ? 'Super Admin' : 'Admin Panel'}
            </span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#0055FF] to-[#00A3FF] text-white shadow-lg shadow-blue-500/30'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon size={20} />
                <span className={`text-sm ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="px-3 py-2 mb-2 flex items-center gap-2 text-xs text-gray-300">
            {isSuperAdmin ? (
              <ShieldAlert size={14} className="text-amber-400" />
            ) : (
              <ShieldCheck size={14} className="text-[#00A3FF]" />
            )}
            <span className="truncate">{name}</span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-xl transition"
          >
            <LogOut size={20} />
            <span className="text-sm font-bold">Logout</span>
          </button>
        </div>
      </aside>

      {/* ============== MAIN CONTENT ============== */}
      <main className="flex-1 lg:ml-[260px] w-full relative pb-28 lg:pb-0">
        <div className="p-5 lg:p-8">
          <Outlet />
        </div>
      </main>

      {/* ============== MOBILE DOCK (mirrors Layout) ============== */}
      <div
        ref={containerRef}
        className="lg:hidden fixed inset-0 z-50 pointer-events-none overflow-hidden"
      >
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 bg-[#031A4A]/40 backdrop-blur-sm pointer-events-auto"
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: layout.side === 'up' ? 10 : -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: layout.side === 'up' ? 10 : -10 }}
              transition={{ type: 'spring', stiffness: 340, damping: 28 }}
              className="pointer-events-auto absolute flex flex-col items-center"
              style={{
                left: layout.menuLeft,
                top: layout.menuTop,
                width: menuWidth,
                gap: GAP,
              }}
            >
              {navItems.map((item, i) => {
                const active = isActive(item.path);
                return (
                  <motion.button
                    key={item.path}
                    initial={{ opacity: 0, scale: 0.5, y: layout.side === 'up' ? 20 : -20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 26,
                      delay: i * 0.035,
                    }}
                    onClick={() => { navigate(item.path); setMenuOpen(false); }}
                    className="relative w-14 h-14 rounded-2xl flex flex-col items-center justify-center shadow-lg active:scale-95"
                    style={{
                      background: active
                        ? 'linear-gradient(135deg, #0055FF 0%, #00A3FF 100%)'
                        : 'rgba(255,255,255,0.98)',
                      border: active ? '1px solid transparent' : '1px solid #E8EEFA',
                      color: active ? '#fff' : '#031A4A',
                      boxShadow: active
                        ? '0 10px 24px rgba(0,85,255,0.45)'
                        : '0 8px 20px rgba(3,26,74,0.10)',
                      backdropFilter: 'blur(8px)',
                    }}
                    aria-label={item.label}
                  >
                    <item.icon size={20} strokeWidth={active ? 2.6 : 2.1} />
                    <span
                      className="text-[8px] mt-0.5 font-bold tracking-wide"
                      style={{ opacity: active ? 1 : 0.75 }}
                    >
                      {item.label}
                    </span>
                    {active && (
                      <span
                        className="absolute -right-1 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#00A3FF]"
                        style={{ boxShadow: '0 0 8px rgba(0,163,255,0.9)' }}
                      />
                    )}
                  </motion.button>
                );
              })}

              {/* Logout item */}
              <motion.button
                initial={{ opacity: 0, scale: 0.5, y: layout.side === 'up' ? 20 : -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 26,
                  delay: navItems.length * 0.035,
                }}
                onClick={() => { setMenuOpen(false); handleLogout(); }}
                className="relative w-14 h-14 rounded-2xl flex flex-col items-center justify-center shadow-lg active:scale-95"
                style={{
                  background: 'rgba(255,255,255,0.98)',
                  border: '1px solid #FEE2E2',
                  color: '#EF4444',
                  boxShadow: '0 8px 20px rgba(3,26,74,0.10)',
                  backdropFilter: 'blur(8px)',
                }}
                aria-label="Logout"
              >
                <LogOut size={20} strokeWidth={2.1} />
                <span className="text-[8px] mt-0.5 font-bold tracking-wide opacity-75">
                  Logout
                </span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Draggable toggle */}
        <motion.button
          ref={btnRef}
          drag
          dragConstraints={containerRef}
          dragElastic={0}
          dragMomentum={false}
          dragTransition={{ bounceStiffness: 600, bounceDamping: 30 }}
          onTap={() => setMenuOpen((o) => !o)}
          initial={false}
          className="pointer-events-auto absolute right-5 bottom-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#0055FF] to-[#00A3FF] text-white flex items-center justify-center active:scale-95"
          style={{ touchAction: 'none' }}
          aria-label="Toggle navigation"
        >
          <span
            className="absolute inset-0 rounded-full"
            style={{
              boxShadow:
                '0 12px 32px rgba(0,85,255,0.45), 0 0 0 6px rgba(0,85,255,0.10)',
            }}
          />
          {/* Tiny role badge */}
          <span
            className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[7px] font-extrabold tracking-wider"
            style={{
              background: isSuperAdmin ? '#F59E0B' : '#10B981',
              color: '#031A4A',
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            }}
          >
            {isSuperAdmin ? 'SUPER' : 'ADMIN'}
          </span>
          <AnimatePresence mode="wait" initial={false}>
            {menuOpen ? (
              <motion.span
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="relative z-10"
              >
                <X size={24} strokeWidth={2.6} />
              </motion.span>
            ) : (
              <motion.span
                key="menu"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="relative z-10"
              >
                <Menu size={24} strokeWidth={2.6} />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}