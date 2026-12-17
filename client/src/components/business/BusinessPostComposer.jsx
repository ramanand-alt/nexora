import { useRef, useState } from 'react';
import { Globe, Image as ImageIcon, Loader2, Send, X } from 'lucide-react';
import { api } from '../../lib/api';

export default function BusinessPostComposer({ business, token, onPosted }) {
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const onFile = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (selected.size > 20 * 1024 * 1024) {
      setError('File must be under 20 MB');
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    event.target.value = null;
  };

  const clearFile = () => {
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview('');
  };

  const submit = async () => {
    if (!content.trim() && !file) {
      setError('Write something or attach media');
      return;
    }
    setPosting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('content', content.trim());
      formData.append('visibility', visibility);
      formData.append('asBusiness', 'true');
      if (file) formData.append('media', file);

      const post = await api.createPost(formData, token);
      setContent('');
      clearFile();
      setVisibility('public');
      onPosted?.(post);
    } catch (requestError) {
      setError(requestError.message || 'Failed to post');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center gap-3">
        <img
          src={business?.logoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(business?.brandName || 'Business')}`}
          alt=""
          className="h-10 w-10 rounded-xl border border-gray-200 object-cover"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-gray-900">{business?.brandName || business?.legalName}</p>
          <p className="text-[10px] text-gray-500">Posting as business page</p>
        </div>
      </div>

      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        rows={4}
        maxLength={5000}
        placeholder={`What's new at ${business?.brandName || 'your company'}?`}
        className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#00A3FF]"
      />

      {preview && (
        <div className="relative mt-3 overflow-hidden rounded-xl border border-gray-200">
          {file?.type.startsWith('video/') ? (
            <video src={preview} controls className="max-h-60 w-full object-cover" />
          ) : (
            <img src={preview} alt="Preview" className="max-h-60 w-full object-cover" />
          )}
          <button
            type="button"
            onClick={clearFile}
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
            aria-label="Remove media"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100"
          >
            <ImageIcon size={14} /> Media
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={onFile}
          />
          <div className="flex items-center gap-1.5 rounded-lg bg-gray-50 px-2 py-2 text-xs font-bold text-gray-600">
            <Globe size={13} />
            <select
              value={visibility}
              onChange={(event) => setVisibility(event.target.value)}
              className="cursor-pointer bg-transparent outline-none"
            >
              <option value="public">Public</option>
              <option value="companions">Companions</option>
              <option value="private">Private</option>
            </select>
          </div>
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={posting}
          className="flex items-center gap-1.5 rounded-xl bg-[#00A3FF] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 disabled:opacity-60"
        >
          {posting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          {posting ? 'Posting...' : 'Post'}
        </button>
      </div>
    </div>
  );
}
