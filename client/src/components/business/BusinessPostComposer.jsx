import { useRef, useState } from 'react';
import {
  Image as ImageIcon, X, Loader2, Send,
  Bold, Italic, Underline, List, ListOrdered,
  Link as LinkIcon, Heading2, Quote, Pencil,
} from 'lucide-react';
import { api } from '../../lib/api';

export default function BusinessPostComposer({ business, token, onPosted }) {
  const [expanded, setExpanded] = useState(false);
  const [visibility, setVisibility] = useState('public');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [editorText, setEditorText] = useState('');
  const editorRef = useRef(null);
  const fileRef = useRef(null);

  const businessAvatar =
    business?.logoUrl ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(business?.brandName || 'B')}`;

  const openComposer = () => {
    setExpanded(true);
    setError('');
    setTimeout(() => editorRef.current?.focus(), 50);
  };

  const closeComposer = () => {
    if (posting) return;
    setExpanded(false);
    setError('');
    clearFile();
    setEditorText('');
    setVisibility('public');
    if (editorRef.current) editorRef.current.innerHTML = '';
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError('Please select an image');
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setError('Image must be under 20 MB');
      return;
    }
    setError('');
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const clearFile = () => {
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview('');
  };

  const formatText = (command, value = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
  };

  const insertLink = () => {
    const url = window.prompt('Enter the link URL:');
    if (!url) return;
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        setError('Please enter a valid http or https URL');
        return;
      }
      formatText('createLink', parsed.href);
    } catch {
      setError('Please enter a valid URL');
    }
  };

  const submit = async () => {
    const editorHtml = editorRef.current?.innerHTML || '';
    const plainText = editorRef.current?.innerText?.trim() || '';
    if (!plainText && !file) {
      setError('Write something or attach an image');
      return;
    }
    setPosting(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('content', plainText ? editorHtml : '');
      fd.append('visibility', visibility);
      fd.append('asBusiness', 'true');
      if (business?._id) fd.append('businessId', business._id);
      if (file) fd.append('media', file);

      const post = await api.createPost(fd, token);

      // Clear editor
      if (editorRef.current) editorRef.current.innerHTML = '';
      setEditorText('');
      clearFile();
      setVisibility('public');
      onPosted?.(post);
      setExpanded(false);
    } catch (e) {
      setError(e.message || 'Failed to post');
    } finally {
      setPosting(false);
    }
  };

  const tools = [
    { icon: Bold, command: 'bold', label: 'Bold' },
    { icon: Italic, command: 'italic', label: 'Italic' },
    { icon: Underline, command: 'underline', label: 'Underline' },
    { icon: Heading2, command: 'formatBlock', value: 'H2', label: 'Heading' },
    { icon: List, command: 'insertUnorderedList', label: 'Bulleted list' },
    { icon: ListOrdered, command: 'insertOrderedList', label: 'Numbered list' },
    { icon: Quote, command: 'formatBlock', value: 'BLOCKQUOTE', label: 'Quote' },
  ];

  const hasContent = editorText.trim().length > 0 || Boolean(file);

  if (!expanded) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5">
        <div className="flex gap-3 items-start">
          <img
            src={businessAvatar}
            alt=""
            className="w-10 h-10 rounded-full border border-gray-200 object-cover shrink-0"
          />
          <button
            type="button"
            onClick={openComposer}
            className="flex-1 min-h-[52px] bg-[#F4F7FE] rounded-xl p-3 sm:p-4 text-left text-sm text-gray-500 hover:ring-2 hover:ring-[#00A3FF]/40 transition"
          >
            What's new at {business?.brandName || 'your company'}?
          </button>
        </div>
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
          <button
            type="button"
            onClick={openComposer}
            className="text-blue-500 hover:bg-blue-50 p-2 rounded-full flex items-center gap-2 text-xs font-bold transition"
          >
            <ImageIcon size={18} /> Photo
          </button>
          <button
            type="button"
            onClick={openComposer}
            className="bg-[#00A3FF] text-white px-5 py-2 rounded-full text-xs font-bold flex items-center gap-2 hover:bg-blue-600 transition"
          >
            <Pencil size={14} /> Create Post
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={businessAvatar}
            alt=""
            className="w-10 h-10 rounded-xl border border-gray-200 object-cover shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 truncate">{business?.brandName}</p>
            <p className="text-[10px] text-gray-500">Posting as business page</p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeComposer}
          disabled={posting}
          className="p-2 rounded-full bg-gray-100 hover:bg-red-50 hover:text-red-500 transition disabled:opacity-50"
          aria-label="Close composer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Toolbar */}
      <div className="px-2 py-1.5 border-y border-gray-100 bg-gray-50 rounded-t-xl flex flex-wrap items-center gap-1">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => formatText(tool.command, tool.value || null)}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition"
            >
              <Icon size={17} />
            </button>
          );
        })}
        <button
          type="button"
          title="Insert link"
          onMouseDown={(e) => e.preventDefault()}
          onClick={insertLink}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition"
        >
          <LinkIcon size={17} />
        </button>
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="Write your business post"
        aria-multiline="true"
        data-placeholder={`What's new at ${business?.brandName || 'your company'}?`}
        onInput={(e) => {
          setEditorText(e.currentTarget.innerText);
          if (error) setError('');
        }}
        className="business-post-editor min-h-[160px] max-h-[420px] overflow-y-auto outline-none px-3 py-3 text-sm text-gray-800 leading-relaxed break-words"
      />

      {/* Image preview */}
      {preview && (
        <div className="relative mt-3 rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
          <button
            type="button"
            onClick={clearFile}
            aria-label="Remove image"
            className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-500 transition"
          >
            <X size={14} />
          </button>
          <img src={preview} alt="preview" className="w-full max-h-72 object-contain" />
          <div className="px-3 py-2 text-xs text-gray-500 truncate">{file?.name}</div>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      {/* Action row */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-gray-600 bg-gray-50 hover:bg-gray-100 transition"
          >
            <ImageIcon size={14} /> Photo
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFile}
          />

          <select
            value={visibility}
            onChange={(e) => setVisibility(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-lg px-2 py-2 text-xs font-bold text-gray-700 outline-none focus:ring-2 focus:ring-[#00A3FF] cursor-pointer"
          >
            <option value="public">Public</option>
            <option value="companions">Companions</option>
            <option value="private">Private</option>
          </select>
        </div>

        <button
          onClick={submit}
          disabled={posting || !hasContent}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00A3FF] hover:bg-blue-600 disabled:opacity-60"
        >
          {posting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          {posting ? 'Posting...' : 'Post'}
        </button>
      </div>

      {/* Editor styles — scoped to this component so they don't leak */}
      <style>{`
        .business-post-editor:empty::before {
          content: attr(data-placeholder);
          color: #9CA3AF;
          pointer-events: none;
        }
        .business-post-editor h2 {
          font-size: 1.25rem;
          font-weight: 700;
          margin: 0.5rem 0;
        }
        .business-post-editor ul {
          list-style: disc;
          padding-left: 1.5rem;
        }
        .business-post-editor ol {
          list-style: decimal;
          padding-left: 1.5rem;
        }
        .business-post-editor blockquote {
          border-left: 4px solid #60A5FA;
          padding-left: 0.75rem;
          margin: 0.5rem 0;
          color: #4B5563;
        }
        .business-post-editor a {
          color: #0284C7;
          text-decoration: underline;
        }
      `}</style>
    </div>
  );
}