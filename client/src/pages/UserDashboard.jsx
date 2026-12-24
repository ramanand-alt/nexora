import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Crown, LayoutDashboard, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function UserDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const hasPremium =
    user?.plan === 'premium' &&
    (!user?.planExpiresAt || new Date(user.planExpiresAt) > new Date());

  if (!hasPremium) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-xl border border-gray-100">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-[#031A4A] to-[#0055FF] flex items-center justify-center">
            <Crown size={28} className="text-yellow-300" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Premium Feature</h2>
          <p className="text-sm text-gray-500 leading-relaxed mb-5">
            The personal dashboard is available for Nexora Premium members only.
          </p>
          <button onClick={() => navigate('/premium', { replace: true })} className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF]">
            View Plans
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-xl border border-gray-100">
        <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-gradient-to-br from-[#00A3FF] to-[#0055FF] flex items-center justify-center">
          <Sparkles size={36} className="text-white" />
        </div>
        <LayoutDashboard size={24} className="mx-auto mb-3 text-[#00A3FF]" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Dashboard Coming Soon</h1>
        <p className="text-sm text-gray-500 leading-relaxed mb-6">
          A personal dashboard for {user?.name?.split(' ')[0] || 'you'}, with analytics, activity, and earnings, is on the way.
        </p>
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF]">
          <ArrowLeft size={16} /> Go Back
        </button>
      </div>
    </div>
  );
}
