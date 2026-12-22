import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { api } from '../lib/api';

export default function PromoteKhaltiReturn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const ranRef = useRef(false);
  const [status, setStatus] = useState('checking');
  const [message, setMessage] = useState('Verifying payment...');

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    const pidx = params.get('pidx');
    const khaltiStatus = params.get('status');
    if (!pidx) {
      setStatus('failed');
      setMessage('Missing payment reference');
      return;
    }
    if (khaltiStatus && khaltiStatus !== 'Completed') {
      setStatus('failed');
      setMessage(`Payment ${khaltiStatus}`);
      return;
    }
    api.confirmKhaltiPromotion(pidx, token)
      .then(() => {
        setStatus('success');
        setMessage('Your promotion is now active and will appear in Discover.');
      })
      .catch((error) => {
        setStatus('failed');
        setMessage(error.message || 'Payment verification failed');
      });
  }, [params, token]);

  return (
    <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-xl">
        {status === 'checking' && <><Loader2 className="mx-auto mb-3 animate-spin text-[#00A3FF]" size={36} /><p className="text-sm text-gray-500">{message}</p></>}
        {status === 'success' && <><CheckCircle2 className="mx-auto mb-3 text-emerald-500" size={44} /><h2 className="text-lg font-bold text-gray-900">Payment successful</h2><p className="mt-1 text-sm text-gray-500">{message}</p></>}
        {status === 'failed' && <><XCircle className="mx-auto mb-3 text-red-500" size={44} /><h2 className="text-lg font-bold text-gray-900">Payment not completed</h2><p className="mt-1 text-sm text-gray-500">{message}</p></>}
        <button
          type="button"
          onClick={() => navigate('/business', { replace: true })}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#00A3FF] px-4 py-2.5 text-sm font-bold text-white"
        >
          <ArrowLeft size={16} /> Back to Business
        </button>
      </div>
    </div>
  );
}
