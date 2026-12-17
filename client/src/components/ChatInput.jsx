import { useEffect, useRef } from 'react';
import { ArrowUp, Globe, Sparkles, Square } from 'lucide-react';

export default function ChatInput({
  value, onChange, onSend, onStop, loading,
  webSearch, setWebSearch, platformSearch, setPlatformSearch,
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  }, [value]);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!loading) onSend();
    }
  };

  return (
    <div className="w-full">
      <div className="rounded-[22px] border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/60 transition-all focus-within:border-indigo-300 sm:rounded-[25px] sm:p-3">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message Nexon AI..."
          rows={1}
          maxLength={4000}
          className="min-h-[36px] max-h-28 w-full resize-none bg-transparent px-1.5 py-1 text-base leading-5 text-slate-800 outline-none placeholder:text-slate-400 sm:min-h-[42px] sm:px-2 sm:py-2 sm:text-sm"
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setWebSearch(!webSearch)}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:py-2 sm:text-xs ${webSearch ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600'}`}
            >
              <Globe size={14} /><span>Web</span>
            </button>
            <button
              type="button"
              onClick={() => setPlatformSearch(!platformSearch)}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:py-2 sm:text-xs ${platformSearch ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600'}`}
            >
              <Sparkles size={14} /><span>Nexora</span>
            </button>
          </div>
          {loading ? (
            <button type="button" onClick={onStop} className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-red-600 sm:h-10 sm:w-10" title="Stop generating">
              <Square size={14} fill="currentColor" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSend}
              disabled={!value.trim()}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-md disabled:bg-slate-200 disabled:text-slate-400 sm:h-10 sm:w-10"
              title="Send message"
            >
              <ArrowUp size={18} />
            </button>
          )}
        </div>
      </div>
      <p className="mt-3 hidden text-center text-[10px] text-slate-400 sm:block">
        Nexon AI can make mistakes. Verify important information and sources.
      </p>
    </div>
  );
}
