import { useState } from 'react';
import { UserRound, Copy, Check, RefreshCw, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function ChatMessage({ message, onRegenerate, isLastAssistant }) {
  const [copied, setCopied] = useState(false);
  const isAssistant = message.role === 'assistant';
  const content = message.content || '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy response:', error);
    }
  };

  return (
    <div className={`group flex w-full items-start gap-2 py-4 sm:gap-4 sm:py-5 ${isAssistant ? '' : 'flex-row-reverse'}`}>
      <div className="shrink-0 pt-0.5">
        {isAssistant ? (
          <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-white p-1 shadow-sm sm:h-11 sm:w-11">
            <img src="/logo.png" alt="Nexon AI" className="h-full w-full object-contain" />
          </div>
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 shadow-sm sm:h-11 sm:w-11">
            <UserRound size={18} />
          </div>
        )}
      </div>
      <div className={`min-w-0 flex-1 ${isAssistant ? 'max-w-[calc(100%-2.5rem)] sm:max-w-[85%]' : 'flex max-w-[calc(100%-2.5rem)] flex-col items-end sm:max-w-[85%]'}`}>
        <div className={`mb-1.5 flex items-center gap-2 sm:mb-2 ${isAssistant ? '' : 'justify-end'}`}>
          <span className="text-xs font-bold text-slate-800 sm:text-sm">{isAssistant ? 'Nexon AI' : 'You'}</span>
          {isAssistant && <span className="rounded-full border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600">AI Assistant</span>}
        </div>
        <div className={`min-w-0 max-w-full overflow-hidden break-words ${isAssistant ? 'inline-block rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-3 py-2.5 text-slate-700 shadow-sm sm:px-5 sm:py-4' : 'inline-block rounded-2xl rounded-tr-sm bg-gradient-to-br from-indigo-600 to-blue-600 px-3 py-2.5 text-white shadow-md sm:px-4 sm:py-3'}`}>
          {isAssistant ? (
            <div className="markdown-content max-w-none break-words text-[13px] leading-6 sm:text-sm sm:leading-7">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{ a: ({ children, href }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> }}
              >
                {content}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="whitespace-pre-wrap break-words text-[13px] leading-6 sm:text-sm sm:leading-7">{content}</p>
          )}
        </div>
        {isAssistant && Array.isArray(message.sources) && message.sources.length > 0 && (
          <div className="mt-3 w-full">
            <div className="mb-2 flex items-center gap-2">
              <ExternalLink size={13} className="text-indigo-500" />
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Sources</h4>
            </div>
            <div className="flex flex-col gap-2">
              {message.sources.map((source, index) => (
                <a key={source.url || index} href={source.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 text-xs transition hover:border-indigo-200 hover:bg-indigo-50/50">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-600">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-600">{source.title || source.url}</span>
                  <ExternalLink size={12} className="shrink-0 text-slate-400" />
                </a>
              ))}
            </div>
          </div>
        )}
        {isAssistant && (
          <div className="mt-2 flex items-center gap-1 sm:mt-3">
            <button onClick={handleCopy} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-400 hover:bg-indigo-50 hover:text-indigo-600">
              {copied ? <><Check size={13} className="text-emerald-500" /><span className="text-emerald-600">Copied</span></> : <><Copy size={13} /><span>Copy</span></>}
            </button>
            {isLastAssistant && onRegenerate && (
              <button onClick={onRegenerate} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-400 hover:bg-indigo-50 hover:text-indigo-600">
                <RefreshCw size={13} /><span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
