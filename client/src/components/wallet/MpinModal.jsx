import { useState } from 'react';
import { X, ShieldCheck, Loader2, Lock } from 'lucide-react';
import { api } from '../../lib/api';

export default function MpinModal({ mode = 'setup', token, onClose, onDone }) {
  const [currentMpin, setCurrentMpin] = useState('');
  const [newMpin, setNewMpin] = useState('');
  const [confirmMpin, setConfirmMpin] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!/^\d{4,6}$/.test(newMpin)) return setError('MPIN must be 4–6 digits');
    if (newMpin !== confirmMpin) return setError('MPINs do not match');
    if (mode === 'change' && !/^\d{4,6}$/.test(currentMpin)) {
      return setError('Enter your current MPIN');
    }

    setSaving(true);
    setError('');
    try {
      if (mode === 'setup') {
        await api.setupMpin(newMpin, token);
      } else {
        await api.changeMpin(currentMpin, newMpin, token);
      }
      onDone?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save MPIN');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !saving && onClose()}>
      <div onClick={(event) => event.stopPropagation()} className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Lock size={18} className="text-emerald-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">{mode === 'setup' ? 'Set MPIN' : 'Change MPIN'}</h3>
              <p className="text-[10px] text-gray-500">Your MPIN protects coin transfers</p>
            </div>
          </div>
          <button onClick={() => !saving && onClose()} className="p-1.5 rounded-full hover:bg-gray-100"><X size={18} /></button>
        </div>

        <div className="p-4 space-y-3">
          {mode === 'change' && (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Current MPIN</label>
              <input type="password" inputMode="numeric" maxLength={6} value={currentMpin} onChange={(event) => setCurrentMpin(event.target.value.replace(/\D/g, ''))} placeholder="••••" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-center text-lg font-bold tracking-[0.3em] outline-none focus:ring-2 focus:ring-[#00A3FF]" />
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">MPIN (4–6 digits)</label>
            <input type="password" inputMode="numeric" maxLength={6} value={newMpin} onChange={(event) => setNewMpin(event.target.value.replace(/\D/g, ''))} placeholder="••••" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-center text-lg font-bold tracking-[0.3em] outline-none focus:ring-2 focus:ring-[#00A3FF]" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Confirm MPIN</label>
            <input type="password" inputMode="numeric" maxLength={6} value={confirmMpin} onChange={(event) => setConfirmMpin(event.target.value.replace(/\D/g, ''))} placeholder="••••" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-center text-lg font-bold tracking-[0.3em] outline-none focus:ring-2 focus:ring-[#00A3FF]" />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <p className="text-[10px] text-gray-500 flex items-start gap-1.5"><ShieldCheck size={12} className="text-emerald-500 mt-0.5 shrink-0" />Never share your MPIN. Nexora staff will never ask for it.</p>
        </div>

        <div className="p-4 border-t border-gray-100 flex gap-2">
          <button onClick={() => !saving && onClose()} disabled={saving} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-gray-600 bg-gray-100 disabled:opacity-50">Cancel</button>
          <button onClick={submit} disabled={saving || !newMpin || !confirmMpin || (mode === 'change' && !currentMpin)} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50 flex items-center justify-center gap-2">
            {saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : mode === 'setup' ? 'Set MPIN' : 'Change MPIN'}
          </button>
        </div>
      </div>
    </div>
  );
}
