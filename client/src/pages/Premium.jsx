import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Crown, Loader2, Star, Zap } from 'lucide-react';
import { api } from '../lib/api';

const featureIcons = {
  'Plus badge on profile': Star,
  'Premium badge on profile': Crown,
  'Advanced profile customization': Zap,
  'Premium profile themes': Star,
  'Detailed analytics dashboard': Zap,
  'Exclusive themes': Star,
  'Higher limits on all features': Zap,
  'More promotion priority': Zap,
};

export default function Premium() {
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const [plans, setPlans] = useState([]);
  const [myPlan, setMyPlan] = useState(null);
  const [billing, setBilling] = useState('monthly');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getPlans(token).catch(() => []),
      token ? api.getMyPlan(token).catch(() => null) : Promise.resolve(null),
    ])
      .then(([plansResult, myPlanResult]) => {
        setPlans(Array.isArray(plansResult) ? plansResult : []);
        setMyPlan(myPlanResult);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const subscribe = async (planKey) => {
    if (!token) return navigate('/login', { state: { from: '/premium' } });
    navigate(`/premium/pay?plan=${encodeURIComponent(planKey)}&billing=${encodeURIComponent(billing)}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#00A3FF]" size={28} />
      </div>
    );
  }

  const currentPlan = myPlan?.plan || 'free';

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
        <button onClick={() => navigate(-1)} className="p-2 bg-gray-50 rounded-full"><ArrowLeft size={20} /></button>
        <h1 className="text-lg font-bold text-gray-900">Premium Plans</h1>
      </div>
      <div className="max-w-5xl mx-auto p-4">
        <div className="flex justify-center mb-6">
          <div className="inline-flex bg-white rounded-xl border border-gray-100 p-1 shadow-sm">
            {['monthly', 'yearly'].map((option) => (
              <button
                key={option}
                onClick={() => setBilling(option)}
                className={`px-5 py-2 rounded-lg text-xs font-bold transition ${billing === option ? 'bg-[#00A3FF] text-white' : 'text-gray-600'}`}
              >
                {option === 'monthly' ? 'Monthly' : 'Yearly'}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const isCurrent = plan.key === currentPlan;
            const isPremium = plan.key === 'premium';
            const isPlus = plan.key === 'plus';
            const price = billing === 'yearly' ? plan.priceYearly : plan.priceMonthly;
            return (
              <div key={plan.key} className={`relative bg-white rounded-3xl border-2 p-6 shadow-sm ${isPremium ? 'border-[#031A4A] shadow-xl' : isPlus ? 'border-[#00A3FF]' : 'border-gray-100'}`}>
                {isPremium && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#031A4A] text-white text-[10px] font-bold uppercase px-3 py-1 rounded-full">Most Popular</div>}
                <div className={`w-11 h-11 rounded-xl mb-3 flex items-center justify-center ${isPremium ? 'bg-[#031A4A] text-yellow-300' : isPlus ? 'bg-[#00A3FF] text-white' : 'bg-gray-100 text-gray-600'}`}>
                  {isPremium ? <Crown size={20} /> : isPlus ? <Star size={20} /> : <CheckCircle2 size={20} />}
                </div>
                <h2 className="text-xl font-bold text-gray-900">{plan.name}</h2>
                <div className="mb-5 mt-4">
                  <span className="text-4xl font-extrabold text-gray-900">NPR {price}</span>
                  <span className="text-sm text-gray-500 ml-1">/{billing === 'yearly' ? 'year' : 'month'}</span>
                </div>
                <ul className="space-y-2 mb-6">
                  {(plan.features || []).map((feature, index) => {
                    const Icon = featureIcons[feature] || CheckCircle2;
                    return (
                      <li key={index} className="flex items-start gap-2 text-xs text-gray-700">
                        <Icon size={14} className="shrink-0 mt-0.5 text-[#00A3FF]" />
                        <span>{feature}</span>
                      </li>
                    );
                  })}
                </ul>
                {isCurrent ? (
                  <button disabled className="w-full py-3 rounded-xl text-sm font-bold bg-gray-100 text-gray-500">Current Plan</button>
                ) : plan.key === 'free' ? (
                  <button disabled className="w-full py-3 rounded-xl text-sm font-bold bg-gray-100 text-gray-400">Always Available</button>
                ) : (
                  <button
                    onClick={() => subscribe(plan.key)}
                    disabled={false}
                    className={`w-full py-3 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60 ${isPremium ? 'bg-[#031A4A]' : 'bg-[#00A3FF]'}`}
                  >
                    Upgrade to {plan.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
