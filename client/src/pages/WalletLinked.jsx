import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Plus, X, Loader2, Trash2, CheckCircle2,
  Wallet as WalletIcon, Smartphone, Landmark,
} from 'lucide-react';
import { api } from '../lib/api';

const PROVIDERS = [
  { id: 'khalti', label: 'Khalti', icon: Smartphone, color: 'text-purple-600 bg-purple-50' },
  { id: 'esewa', label: 'eSewa', icon: WalletIcon, color: 'text-emerald-600 bg-emerald-50' },
  { id: 'imepay', label: 'IME Pay', icon: Smartphone, color: 'text-rose-600 bg-rose-50' },
  { id: 'bank', label: 'Bank Account', icon: Landmark, color: 'text-blue-600 bg-blue-50' },
];

export default function WalletLinked() {
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [provider, setProvider] = useState('khalti');
  const [label, setLabel] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addError, setAddError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.listLinkedWallets(token);
      setItems(Array.isArray(list) ? list : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setProvider('khalti');
    setLabel('');
    setAccountName('');
    setAccountNumber('');
    setBankName('');
    setBranchName('');
    setIsDefault(false);
    setAddError('');
    setShowAdd(true);
  };

  const submitAdd = async () => {
    setSaving(true);
    setAddError('');
    try {
      await api.addLinkedWallet(
        { provider, label, accountName, accountNumber, bankName, branchName, isDefault },
        token
      );
      setShowAdd(false);
      load();
    } catch (err) {
      setAddError(err.message || 'Failed to add');
    } finally {
      setSaving(false);
    }
  };

  const makeDefault = async (id) => {
    try {
      await api.updateLinkedWallet(id, { isDefault: true }, token);
      load();
    } catch (err) {
      alert(err.message || 'Failed to set default');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Remove this payment method?')) return;
    try {
      await api.removeLinkedWallet(id, token);
      setItems((previous) => previous.filter((item) => item._id !== id));
    } catch (err) {
      alert(err.message || 'Failed to remove');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
        <button onClick={() => navigate(-1)} className="p-2 bg-gray-50 rounded-full"><ArrowLeft size={20} /></button>
        <h1 className="text-lg font-bold text-gray-900">Linked Wallets & Banks</h1>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {error && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{error}</div>}
        <button onClick={openAdd} className="w-full flex items-center justify-center gap-2 bg-[#00A3FF] text-white py-3 rounded-xl font-bold text-sm">
          <Plus size={16} /> Add Payment Method
        </button>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-[#00A3FF]" /></div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center">
              <Landmark size={36} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm font-bold text-gray-900">No payment methods linked</p>
              <p className="text-xs text-gray-500 mt-1">Add Khalti, eSewa, IME Pay, or a bank account.</p>
            </div>
          ) : items.map((wallet) => {
            const providerInfo = PROVIDERS.find((item) => item.id === wallet.provider) || PROVIDERS[0];
            const Icon = providerInfo.icon;
            return (
              <div key={wallet._id} className="p-4 border-b border-gray-50 last:border-0 flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${providerInfo.color}`}><Icon size={20} /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-gray-900 truncate">{wallet.label || providerInfo.label}</p>
                    {wallet.isDefault && <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full"><CheckCircle2 size={10} /> DEFAULT</span>}
                  </div>
                  <p className="text-[11px] text-gray-500 truncate">
                    {wallet.provider === 'bank' ? `${wallet.bankName || 'Bank'} • ${wallet.maskedAccount || ''}` : wallet.maskedAccount}
                    {wallet.accountName ? ` • ${wallet.accountName}` : ''}
                  </p>
                </div>
                {!wallet.isDefault && <button onClick={() => makeDefault(wallet._id)} className="text-[10px] font-bold text-[#00A3FF]">Set default</button>}
                <button onClick={() => remove(wallet._id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg" aria-label="Remove"><Trash2 size={14} /></button>
              </div>
            );
          })}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !saving && setShowAdd(false)}>
          <div onClick={(event) => event.stopPropagation()} className="bg-white w-full max-w-md rounded-2xl shadow-2xl max-h-[85vh] flex flex-col">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-base font-bold">Add Payment Method</h3>
              <button onClick={() => !saving && setShowAdd(false)} className="p-1.5 rounded-full hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Provider</label>
                <div className="grid grid-cols-2 gap-2">
                  {PROVIDERS.map((providerInfo) => {
                    const Icon = providerInfo.icon;
                    const active = provider === providerInfo.id;
                    return (
                      <button key={providerInfo.id} onClick={() => setProvider(providerInfo.id)} className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold ${active ? 'border-[#00A3FF] bg-blue-50 text-[#00A3FF]' : 'border-gray-200 text-gray-600'}`}>
                        <Icon size={16} /> {providerInfo.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              {provider === 'bank' && (
                <>
                  <div><label className="block text-xs font-bold text-gray-700 mb-1">Bank Name</label><input value={bankName} onChange={(event) => setBankName(event.target.value)} placeholder="e.g. NIC Asia Bank" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-700 mb-1">Branch</label><input value={branchName} onChange={(event) => setBranchName(event.target.value)} placeholder="Optional" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none" /></div>
                </>
              )}
              <div><label className="block text-xs font-bold text-gray-700 mb-1">{provider === 'bank' ? 'Account Number' : 'Wallet Number'}</label><input value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} placeholder={provider === 'bank' ? '0123456789012345' : '98XXXXXXXX'} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none" /></div>
              <div><label className="block text-xs font-bold text-gray-700 mb-1">Account Holder Name</label><input value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder="Full name" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none" /></div>
              <div><label className="block text-xs font-bold text-gray-700 mb-1">Label (optional)</label><input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. My Khalti" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none" /></div>
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer"><input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} className="w-4 h-4" /> Set as default payment method</label>
              {addError && <p className="text-xs text-red-600">{addError}</p>}
            </div>
            <div className="p-4 border-t border-gray-100 flex gap-2">
              <button onClick={() => !saving && setShowAdd(false)} disabled={saving} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-gray-600 bg-gray-100">Cancel</button>
              <button onClick={submitAdd} disabled={saving} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-[#00A3FF] flex items-center justify-center gap-2">{saving ? <><Loader2 size={14} className="animate-spin" /> Adding…</> : 'Add Method'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
