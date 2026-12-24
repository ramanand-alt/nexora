import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function WalletKhaltiReturn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const token = localStorage.getItem('nexora_token');
  const [status, setStatus] = useState('checking');
  const [message, setMessage] = useState('Verifying your payment with Khalti…');
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const pidx = params.get('pidx');
    const khaltiStatus = params.get('status');
    if (!pidx) {
      setStatus('failed');
      setMessage('Missing payment reference. If you were charged, contact support.');
      return;
    }
    if (khaltiStatus && khaltiStatus !== 'Completed') {
      setStatus('failed');
      setMessage(`Payment was not completed (${khaltiStatus}).`);
      return;
    }

    api.khaltiVerify(pidx, token)
      .then(async (res) => {
        if (res?.success) {
          let pendingPlan = null;
          try {
            pendingPlan = JSON.parse(sessionStorage.getItem('pending_plan_payment') || 'null');
          } catch {}
          if (pendingPlan) {
            try {
              await api.subscribePlan({
                planKey: pendingPlan.planKey,
                billing: pendingPlan.billing,
                paymentMethod: 'khalti',
              }, token);
              sessionStorage.removeItem('pending_plan_payment');
              setStatus('success');
              setMessage('Khalti payment completed and your plan is now active.');
            } catch (err) {
              setStatus('failed');
              setMessage(err.message || 'Payment completed but plan activation failed');
              return;
            }
          } else {
            setStatus('success');
            setMessage(`Added ${res.amount} NXC to your wallet.`);
          }
          try {
            const me = await api.me(token);
            if (me?.user) {
              setUser(me.user);
              localStorage.setItem('nexora_user', JSON.stringify(me.user));
            }
          } catch {}
        } else {
          setStatus('failed');
          setMessage(`Payment status: ${res?.status || 'unknown'}`);
        }
      })
      .catch((e) => {
        setStatus('failed');
        setMessage(e.message || 'Could not verify payment');
      });
  }, [params, token, setUser]);

  return (
    <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 max-w-sm w-full text-center">
        {status === 'checking' && (
          <>
            <Loader2 className="mx-auto text-[#00A3FF] animate-spin mb-3" size={36} />
            <h2 className="text-lg font-bold text-gray-900">Verifying…</h2>
            <p className="text-sm text-gray-500 mt-1">{message}</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto text-emerald-500 mb-3" size={44} />
            <h2 className="text-lg font-bold text-gray-900">Payment successful</h2>
            <p className="text-sm text-gray-500 mt-1">{message}</p>
          </>
        )}
        {status === 'failed' && (
          <>
            <XCircle className="mx-auto text-red-500 mb-3" size={44} />
            <h2 className="text-lg font-bold text-gray-900">Payment not completed</h2>
            <p className="text-sm text-gray-500 mt-1">{message}</p>
          </>
        )}
        <button
          onClick={() => navigate('/wallet', { replace: true })}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[#00A3FF]"
        >
          <ArrowLeft size={16} /> Back to Wallet
        </button>
      </div>
    </div>
  );
}
