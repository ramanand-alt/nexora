import { useEffect, useState } from 'react';
import { Loader2, QrCode, Save, Upload } from 'lucide-react';
import API from '../lib/api';

export default function ManageQrConfig() {
  const [config, setConfig] = useState({
    qrCodeUrl: '', qrAccountName: '', qrAccountNumber: '',
    qrBankName: '', instructions: '', supportEmail: '', supportPhone: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    API.get('/manage/qr-config')
      .then((result) => setConfig(result.data || config))
      .catch((err) => alert(err.response?.data?.error || 'Failed to load QR config'))
      .finally(() => setLoading(false));
  }, []);

  const uploadQr = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return alert('Please select an image');
    setUploading(true);
    try {
      const signature = await API.post('/manage/upload-signature', { folder: 'nexora_qr' });
      const { apiKey, cloudName, signature: signed, timestamp, folder } = signature.data;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('folder', folder);
      formData.append('signature', signed);
      const result = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await result.json();
      if (!result.ok || !data.secure_url) throw new Error('Upload failed');
      setConfig((current) => ({ ...current, qrCodeUrl: data.secure_url }));
    } catch (err) {
      alert(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await API.put('/manage/qr-config', config);
      alert('Saved');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-1"><QrCode className="text-[#00A3FF]" /> QR Payment Setup</h1>
      <p className="text-sm text-gray-500 mb-6">Configure the QR code shown for plan payments.</p>
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
        <div>
          <label className="block text-xs font-bold mb-2">QR Code Image</label>
          <div className="flex items-center gap-4">
            {config.qrCodeUrl
              ? <img src={config.qrCodeUrl} alt="QR" className="w-32 h-32 object-contain border rounded-xl" />
              : <div className="w-32 h-32 rounded-xl bg-gray-50 border-2 border-dashed flex items-center justify-center"><QrCode size={40} className="text-gray-300" /></div>}
            <label className="cursor-pointer bg-[#00A3FF] text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2">
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {uploading ? 'Uploading...' : 'Upload QR'}
              <input type="file" accept="image/*" className="hidden" onChange={uploadQr} />
            </label>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold mb-1">Account Name</label><input value={config.qrAccountName} onChange={(e) => setConfig({ ...config, qrAccountName: e.target.value })} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm" /></div>
          <div><label className="block text-xs font-bold mb-1">Account Number</label><input value={config.qrAccountNumber} onChange={(e) => setConfig({ ...config, qrAccountNumber: e.target.value })} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm" /></div>
          <div className="sm:col-span-2"><label className="block text-xs font-bold mb-1">Bank Name</label><input value={config.qrBankName} onChange={(e) => setConfig({ ...config, qrBankName: e.target.value })} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm" /></div>
          <div className="sm:col-span-2"><label className="block text-xs font-bold mb-1">Instructions</label><textarea value={config.instructions} onChange={(e) => setConfig({ ...config, instructions: e.target.value })} rows={3} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm resize-none" /></div>
          <div><label className="block text-xs font-bold mb-1">Support Email</label><input value={config.supportEmail} onChange={(e) => setConfig({ ...config, supportEmail: e.target.value })} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm" /></div>
          <div><label className="block text-xs font-bold mb-1">Support Phone</label><input value={config.supportPhone} onChange={(e) => setConfig({ ...config, supportPhone: e.target.value })} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm" /></div>
        </div>
        <button onClick={save} disabled={saving} className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50 flex items-center justify-center gap-2">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save QR Config
        </button>
      </div>
    </div>
  );
}
