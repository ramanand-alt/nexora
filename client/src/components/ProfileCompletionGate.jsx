import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { UserCircle2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ProfileCompletionPopup from './ProfileCompletionPopup';

const PUBLIC_PATHS = ['/login', '/signup', '/', '/complete-profile'];
const isPublicPath = (pathname) =>
  PUBLIC_PATHS.includes(pathname) || pathname.startsWith('/portfolio/');

export default function ProfileCompletionGate({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPopup, setShowPopup] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!user) return;
    const missing = user.profileMissingFields || [];
    const mustComplete = user.mandatorySinceStart && user.needsProfileCompletion;

    if (mustComplete && !isPublicPath(location.pathname)) {
      navigate('/complete-profile', { replace: true });
      return;
    }

    if (
      !mustComplete &&
      missing.length > 0 &&
      !dismissed &&
      !isPublicPath(location.pathname) &&
      sessionStorage.getItem('nexora_profile_popup_dismissed') !== '1'
    ) {
      setShowPopup(true);
    }
  }, [user, location.pathname, navigate, dismissed]);

  const dismissPopup = () => {
    sessionStorage.setItem('nexora_profile_popup_dismissed', '1');
    setShowPopup(false);
    setDismissed(true);
  };

  const goComplete = () => {
    setShowPopup(false);
    navigate('/complete-profile');
  };

  return (
    <>
      {children}
      <AnimatePresence>
        {showPopup && user && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={dismissPopup}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-2xl"
            >
              <div className="mb-3 flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                  <UserCircle2 size={20} className="text-[#00A3FF]" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-gray-900">Complete your profile</h3>
                  <p className="mt-0.5 text-xs text-gray-500">Add missing details so others can find and trust you.</p>
                </div>
                <button onClick={dismissPopup} className="rounded-full p-1 hover:bg-gray-100" aria-label="Dismiss"><X size={18} /></button>
              </div>
              <ProfileCompletionPopup user={user} onComplete={goComplete} onLater={dismissPopup} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
