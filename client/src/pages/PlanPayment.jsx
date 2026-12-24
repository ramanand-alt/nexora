import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle2, Clock, Crown, FileText, Loader2,
  QrCode, Smartphone, Star, Upload, Wallet, X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const money = (value) =>
  `NPR ${Number(value || 0).toLocaleString('en-NP', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function PlanPayment() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = localStorage.getItem('nexora_token');
  const { user, setUser } = useAuth();
  const planKey = params.get('plan') || 'plus';
  const billing = params.get('billing') || 'monthly';

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('');
  const [qrInfo, setQrInfo] = useState(null);
  const [paymentRequestId, setPaymentRequestId] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState('');
  const [userNote, setUserNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getPlans(token)
      .then((result) => setPlans(Array.isArray(result) ? result : []))
      .catch(() => setPlans([]))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => () => {
    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
  }, [receiptPreview]);

  const plan = plans.find((item) => item.key === planKey);
  const price = plan
    ? (billing === 'yearly' ? plan.priceYearly : plan.priceMonthly)
    : 0;

  const selectRiseupPay = async () => {
    setMethod('riseup_pay');
    setError('');
    setSubmitting(true);
    try {
      await api.subscribePlan({ planKey, billing, paymentMethod: 'riseup_pay' }, token);
      const me = await api.me(token);
      if (me?.user) {
        setUser(me.user);
        localStorage.setItem('nexora_user', JSON.stringify(me.user));
      }
      navigate('/premium', { replace: true });
    } catch (err) {
      setError(err.message || 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  };

  const selectKhalti = async () => {
    setMethod('khalti');
    setError('');
    try {
      const result = await api.khaltiInitiate(price, token);
      if (result?.payment_url) {
        sessionStorage.setItem(
          'pending_plan_payment',
          JSON.stringify({ planKey, billing })
        );
        window.location.href = result.payment_url;
      } else {
        setError('Could not start Khalti payment');
      }
    } catch (err) {
      setError(err.message || 'Could not start Khalti payment');
    }
  };

  const selectQr = async () => {
    setMethod('qr');
    setError('');
    setSubmitting(true);
    try {
      const result = await api.initiatePlanQr({ planKey, billing }, token);
      setPaymentRequestId(result.paymentRequestId);
      setQrInfo(result.qr || null);
    } catch (err) {
      setError(err.message || 'Could not initiate QR payment');
    } finally {
      setSubmitting(false);
    }
  };

  const onReceiptFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      alert('Upload an image or PDF');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('File must be under 10 MB');
      return;
    }
    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    setReceiptFile(file);
    setReceiptPreview(file.type.startsWith('image/') ? URL.createObjectURL(file) : '');
  };

  const submitReceipt = async () => {
    if (!receiptFile) {
      setError('Please upload your payment receipt');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const isPdf = receiptFile.type === 'application/pdf';
      const uploadAuth = await api.createEventUploadSignature(
        isPdf ? 'nexora_event_docs' : 'nexora_posts',
        isPdf ? 'raw' : 'image',
        token
      );
      const formData = new FormData();
      formData.append('file', receiptFile);
      formData.append('api_key', uploadAuth.apiKey);
      formData.append('timestamp', String(uploadAuth.timestamp));
      formData.append('folder', uploadAuth.folder);
      formData.append('signature', uploadAuth.signature);
      const uploadResult = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(uploadAuth.cloudName)}/${isPdf ? 'raw' : 'image'}/upload`,
        { method: 'POST', body: formData }
      );
      const uploadData = await uploadResult.json().catch(() => ({}));
      if (!uploadResult.ok || !uploadData.secure_url) {
        throw new Error('Receipt upload failed');
      }
      await api.submitQrReceipt({
        paymentRequestId,
        receiptUrl: uploadData.secure_url,
        receiptType: isPdf ? 'pdf' : 'image',
        userNote: userNote.trim(),
      }, token);
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Failed to submit receipt');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#00A3FF]" />
      </div>
    );
  }
  if (!plan) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center text-red-500 font-bold">
        Plan not found
      </div>
    );
  }
  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl">
          <Clock size={32} className="mx-auto text-amber-500 mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Payment Under Review</h2>
          <p className="text-sm text-gray-600 mb-5">
            Your receipt was submitted. Admin review usually takes 24–48 hours.
          </p>
          <button onClick={() => navigate('/premium', { replace: true })} className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF]">
            Back to Plans
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
        <button onClick={() => navigate(-1)} className="p-2 bg-gray-50 rounded-full"><ArrowLeft size={20} /></button>
        <h1 className="text-lg font-bold text-gray-900">Pay for {plan.name}</h1>
      </div>
      <div className="max-w-2xl mx-auto p-4 space-y-5">
        <div className="rounded-2xl p-5 border-2 border-[#00A3FF] bg-white flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase text-gray-400">You're purchasing</p>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mt-1">
              {planKey === 'premium'
                ? <Crown size={20} className="text-yellow-500" />
                : <Star size={20} className="text-[#00A3FF]" />}
              {plan.name}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">{billing === 'yearly' ? 'Yearly' : 'Monthly'} billing</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold text-gray-900">{money(price)}</p>
            <p className="text-[10px] text-gray-400">/{billing === 'yearly' ? 'year' : 'month'}</p>
          </div>
        </div>

        {!method && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-2">
            <h2 className="text-sm font-bold text-gray-900 mb-3">Choose Payment Method</h2>
            <button onClick={selectRiseupPay} disabled={submitting} className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-100 hover:border-[#00A3FF] text-left disabled:opacity-50">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center"><Wallet size={18} className="text-amber-600" /></div>
              <div className="flex-1"><p className="text-sm font-bold">Riseup Pay</p><p className="text-xs text-gray-500">Balance: {user?.coins || 0} NXC</p></div>
              {(user?.coins || 0) < price && <span className="text-[10px] font-bold text-red-500">Insufficient</span>}
            </button>
            <button onClick={selectKhalti} className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-100 hover:border-[#00A3FF] text-left">
              <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center"><Smartphone size={18} className="text-purple-600" /></div>
              <div><p className="text-sm font-bold">Khalti</p><p className="text-xs text-gray-500">Pay with Khalti wallet</p></div>
            </button>
            <button onClick={selectQr} disabled={submitting} className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-100 hover:border-[#00A3FF] text-left disabled:opacity-50">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center"><QrCode size={18} className="text-[#00A3FF]" /></div>
              <div><p className="text-sm font-bold">QR / Bank Transfer</p><p className="text-xs text-gray-500">Pay and upload receipt for admin review</p></div>
            </button>
            {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
          </div>
        )}

        {method === 'riseup_pay' && error && (
          <div className="rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-600">{error}</div>
        )}

        {method === 'qr' && (
          <>
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="text-sm font-bold mb-3 flex items-center gap-2"><QrCode size={16} className="text-[#00A3FF]" /> Step 1 — Scan QR</h2>
              {qrInfo?.qrCodeUrl ? (
                <>
                  <img src={qrInfo.qrCodeUrl} alt="Payment QR" className="w-56 h-56 object-contain border rounded-xl mx-auto" />
                  <div className="mt-4 space-y-2 text-sm">
                    {qrInfo.accountName && <div className="flex justify-between"><span className="text-gray-500">Account Name</span><b>{qrInfo.accountName}</b></div>}
                    {qrInfo.accountNumber && <div className="flex justify-between"><span className="text-gray-500">Account Number</span><b>{qrInfo.accountNumber}</b></div>}
                    {qrInfo.bankName && <div className="flex justify-between"><span className="text-gray-500">Bank</span><b>{qrInfo.bankName}</b></div>}
                    <div className="flex justify-between border-t pt-2"><span className="text-gray-500">Amount</span><b className="text-[#00A3FF]">{money(price)}</b></div>
                  </div>
                  {qrInfo.instructions && <p className="mt-3 text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">{qrInfo.instructions}</p>}
                </>
              ) : (
                <p className="text-xs text-gray-400 italic">QR payment details are not configured yet.</p>
              )}
            </div>
            {qrInfo?.qrCodeUrl && (
              <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-2"><Upload size={16} className="text-[#00A3FF]" /> Step 2 — Upload Receipt</h2>
                {!receiptFile ? (
                  <label className="cursor-pointer flex flex-col items-center border-2 border-dashed border-gray-300 rounded-xl p-8">
                    <Upload size={28} className="text-gray-400 mb-2" />
                    <span className="text-sm font-bold">Select receipt</span>
                    <span className="text-[10px] text-gray-400">Image or PDF · max 10 MB</span>
                    <input type="file" accept="image/*,application/pdf" className="hidden" onChange={onReceiptFile} />
                  </label>
                ) : (
                  <div className="relative border border-gray-200 rounded-xl overflow-hidden">
                    {receiptPreview
                      ? <img src={receiptPreview} alt="Receipt preview" className="w-full max-h-64 object-contain" />
                      : <div className="p-6 flex items-center gap-3"><FileText size={32} className="text-gray-400" /><span className="text-sm font-bold truncate">{receiptFile.name}</span></div>}
                    <button onClick={() => { setReceiptFile(null); setReceiptPreview(''); }} className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center"><X size={14} /></button>
                  </div>
                )}
                <textarea value={userNote} onChange={(e) => setUserNote(e.target.value.slice(0, 300))} rows={2} maxLength={300} placeholder="Note for reviewer (optional)" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm resize-none" />
                {error && <p className="text-xs text-red-600">{error}</p>}
                <button onClick={submitReceipt} disabled={submitting || !receiptFile} className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50 flex items-center justify-center gap-2">
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />} Submit for Review
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
