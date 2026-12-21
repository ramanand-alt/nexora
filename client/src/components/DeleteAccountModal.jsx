import { useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { api } from '../lib/api';

export default function DeleteAccountModal({ user, token, onClose, onDeleted }) {
  const [step, setStep] = useState(1);
  const [reason, setReason] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [verifyMethod, setVerifyMethod] = useState('password');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deletionInfo, setDeletionInfo] = useState(null);

  const sendOtp = async () => {
    setBusy(true);
    setError('');
    try {
      await api.requestDeletionOTP(token);
      setOtpSent(true);
    } catch (requestError) {
      setError(requestError.message || 'Could not send verification code.');
    } finally {
      setBusy(false);
    }
  };

  const submitDeletion = async () => {
    setError('');
    if (reason.trim().length < 10) {
      setError('Please provide a reason (at least 10 characters).');
      return;
    }
    if (!acceptedTerms) {
      setError('Accept the deletion terms to continue.');
      return;
    }
    if (verifyMethod === 'password' && !password) {
      setError('Enter your password to continue.');
      return;
    }
    if (verifyMethod === 'otp' && (!otpSent || !/^\d{6}$/.test(otp))) {
      setError('Request and enter the 6-digit email code.');
      return;
    }

    const payload = { reason: reason.trim(), acceptedTerms, verifyMethod };
    if (verifyMethod === 'password') payload.password = password;
    if (verifyMethod === 'otp') payload.otp = otp;

    setBusy(true);
    try {
      const response = await api.requestDeletion(payload, token);
      setDeletionInfo(response);
      setStep(4);
    } catch (requestError) {
      setError(requestError.message || 'Could not schedule account deletion.');
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    if (!busy) onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white text-gray-900 shadow-2xl"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white p-4">
          <h2 id="delete-account-title" className="text-lg font-bold">
            {step === 4 ? 'Account Scheduled for Deletion' : 'Delete Account Permanently'}
          </h2>
          {step !== 4 && (
            <button type="button" onClick={close} disabled={busy} aria-label="Close dialog" className="rounded-full p-1.5 hover:bg-gray-100 disabled:opacity-50">
              <X size={18} />
            </button>
          )}
        </div>

        {step === 1 && (
          <div className="space-y-4 p-5">
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-900">
              <p className="mb-1 flex items-center gap-1 font-bold"><AlertTriangle size={14} /> Before you continue</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Your account will be deactivated immediately.</li>
                <li>Your account record is scheduled for permanent deletion after 30 days.</li>
                <li>You can cancel deletion by signing in and reactivating before the deadline.</li>
                <li>Messages or content already shared with other people may remain visible.</li>
              </ul>
            </div>
            <button type="button" onClick={() => setStep(2)} className="w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700">
              I understand — Continue
            </button>
            <button type="button" onClick={onClose} className="w-full rounded-xl bg-gray-100 py-2.5 text-sm font-bold text-gray-600">
              Cancel
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 p-5">
            <div>
              <label htmlFor="deletion-reason" className="mb-1 block text-xs font-bold text-gray-700">
                Why are you deleting your account?
              </label>
              <textarea
                id="deletion-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value.slice(0, 500))}
                rows={4}
                maxLength={500}
                className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#00A3FF]"
              />
              <p className="mt-1 text-[10px] text-gray-400">{reason.length}/500</p>
            </div>
            <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-gray-50 p-3 text-xs text-gray-700">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                className="mt-0.5 h-4 w-4"
              />
              <span>I understand that the account will be permanently deleted after 30 days unless I reactivate before the deadline.</span>
            </label>
            {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(1)} className="flex-1 rounded-xl bg-gray-100 py-2.5 text-sm font-bold text-gray-600">
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (reason.trim().length < 10) return setError('Please provide a reason (at least 10 characters).');
                  if (!acceptedTerms) return setError('Accept the deletion terms to continue.');
                  setError('');
                  setStep(3);
                }}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700"
              >
                Next: Verify
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 p-5">
            <p className="text-sm text-gray-600">
              Verify your identity before scheduling deletion for {user?.email || 'your account'}.
            </p>
            <div>
              <p className="mb-2 text-xs font-bold text-gray-700">Verification method</p>
              <div className="grid grid-cols-2 gap-2">
                {['password', 'otp'].map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => { setVerifyMethod(method); setError(''); }}
                    aria-pressed={verifyMethod === method}
                    className={`rounded-xl border py-2.5 text-xs font-bold capitalize ${
                      verifyMethod === method
                        ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]'
                        : 'border-gray-200 text-gray-600'
                    }`}
                  >
                    {method === 'otp' ? 'Email code' : 'Password'}
                  </button>
                ))}
              </div>
            </div>
            {verifyMethod === 'password' ? (
              <div>
                <label htmlFor="deletion-password" className="mb-1 block text-xs font-bold text-gray-700">Your password</label>
                <input
                  id="deletion-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={busy || otpSent}
                  className="w-full rounded-xl bg-[#00A3FF] py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {busy ? 'Sending…' : otpSent ? 'Code sent to your email' : 'Send email code'}
                </button>
                {otpSent && (
                  <input
                    aria-label="6-digit email verification code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-center text-lg font-bold tracking-[0.3em]"
                  />
                )}
              </div>
            )}
            {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(2)} disabled={busy} className="flex-1 rounded-xl bg-gray-100 py-2.5 text-sm font-bold text-gray-600 disabled:opacity-50">
                Back
              </button>
              <button type="button" onClick={submitDeletion} disabled={busy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
                {busy ? <><Loader2 size={14} className="animate-spin" /> Scheduling…</> : 'Schedule Deletion'}
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="p-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
              <AlertTriangle size={32} className="text-amber-500" />
            </div>
            <h3 className="mb-2 text-lg font-bold">Account Scheduled for Deletion</h3>
            <p className="mb-4 text-sm leading-relaxed text-gray-600">
              Your account is scheduled to be permanently deleted on{' '}
              <b>
                {deletionInfo?.deletionScheduledFor
                  ? new Date(deletionInfo.deletionScheduledFor).toLocaleDateString()
                  : 'the stated deadline'}
              </b>.
            </p>
            <p className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900">
              Sign in before the deadline and reactivate your account to cancel deletion.
            </p>
            <button type="button" onClick={onDeleted} className="w-full rounded-xl bg-[#00A3FF] py-3 text-sm font-bold text-white">
              Log Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
