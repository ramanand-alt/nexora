import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Crown, Info, Loader2, Wallet } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const money = (value) => `NPR ${value.toLocaleString('en-NP', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PromotePayPage() {
  const { promotionId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const { user } = useAuth();
  const [promotion, setPromotion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('riseup_pay');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!promotionId) return;
    api.getPromotion(promotionId, token)
      .then(setPromotion)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [promotionId, token]);

  const pay = async () => {
    if (!promotion) return;
    setError('');
    setPaying(true);
    try {
      const result = await api.payPromotion(promotionId, paymentMethod, token);
      if (result.payment_url) window.location.href = result.payment_url;
      else navigate('/business', { replace: true });
    } catch (requestError) {
      if (requestError.data?.code === 'KHALTI_UNREACHABLE') {
        setPaymentMethod('riseup_pay');
        setError('Khalti is unreachable right now. Riseup Pay is selected; top up your wallet if your NXC balance is insufficient, or retry Khalti later.');
      } else {
        setError(requestError.message || 'Payment failed');
      }
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#F4F7FE]"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;
  if (!promotion) return <div className="flex min-h-screen items-center justify-center bg-[#F4F7FE] font-bold text-red-500">Promotion not found</div>;
  const coins = user?.coins || 0;
  const total = promotion.totalCost || 0;
  const canUseCoins = coins >= total;

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      <div className="sticky top-0 z-50 flex items-center gap-4 border-b border-gray-100 bg-white px-4 py-4"><button type="button" onClick={() => navigate(-1)} className="rounded-full bg-gray-50 p-2"><ArrowLeft size={20} /></button><h1 className="text-lg font-bold text-gray-900">Payment</h1></div>
      <div className="mx-auto max-w-2xl space-y-4 p-4">
        <section className="rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="mb-3 text-sm font-bold text-gray-900">Promotion Summary</h2>
          <div className="space-y-2 text-sm"><div className="flex justify-between"><span className="text-gray-600">Headline</span><span className="ml-3 truncate font-bold">{promotion.headline}</span></div><div className="flex justify-between"><span className="text-gray-600">Type</span><span className="font-bold capitalize">{promotion.itemType}</span></div><div className="flex justify-between"><span className="text-gray-600">Duration</span><span className="font-bold">{promotion.durationDays} days</span></div><div className="flex justify-between"><span className="text-gray-600">Base × days</span><span className="font-bold">{money(promotion.dailyBudget * promotion.durationDays)}</span></div><div className="flex justify-between border-t border-gray-200 pt-2"><span className="font-bold">Total</span><span className="text-xl font-extrabold text-[#00A3FF]">{money(total)}</span></div></div>
        </section>
        <section className="rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><Wallet size={16} className="text-[#00A3FF]" /> Payment Method</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => setPaymentMethod('riseup_pay')} className={`rounded-xl border p-4 text-left ${paymentMethod === 'riseup_pay' ? 'border-[#00A3FF] bg-blue-50' : 'border-gray-200'}`}><p className="flex items-center gap-1.5 text-sm font-bold"><Crown size={14} className="text-amber-500" /> Riseup Pay</p><p className="mt-0.5 text-[11px] text-gray-500">Pay with NXC coins</p><p className="mt-1 text-[11px] font-bold">Balance: {coins} NXC</p></button>
            <button type="button" onClick={() => setPaymentMethod('khalti')} className={`rounded-xl border p-4 text-left ${paymentMethod === 'khalti' ? 'border-[#00A3FF] bg-blue-50' : 'border-gray-200'}`}><p className="text-sm font-bold">Khalti</p><p className="mt-0.5 text-[11px] text-gray-500">Pay with Khalti wallet</p></button>
          </div>
          {paymentMethod === 'riseup_pay' && !canUseCoins && <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"><Info size={14} className="mt-0.5 shrink-0" />Insufficient NXC balance. Choose Khalti or top up your wallet.</div>}
        </section>
        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <button type="button" onClick={pay} disabled={paying || (paymentMethod === 'riseup_pay' && !canUseCoins)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A3FF] py-3.5 text-sm font-bold text-white disabled:opacity-50">{paying ? <><Loader2 size={16} className="animate-spin" /> Processing…</> : paymentMethod === 'khalti' ? `Continue to Khalti — ${money(total)}` : `Pay ${money(total)} with Riseup Pay`}</button>
      </div>
    </div>
  );
}
