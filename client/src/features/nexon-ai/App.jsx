import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUp, Globe, Sparkles, Square, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api } from '../../lib/api';

export default function NexonChatApp() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [webSearch, setWebSearch] = useState(false);
  const [platformSearch, setPlatformSearch] = useState(true);
  const [language, setLanguage] = useState(() => localStorage.getItem('nexon_language') || 'en');
  const [conversationId, setConversationId] = useState(null);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('nexora_token');
    if (!token) return;
    api.nexonAiConversations(token)
      .then(async (conversations) => {
        if (!conversations.length) return;
        const latest = conversations[0];
        const conversation = await api.nexonAiConversation(latest._id, token);
        setConversationId(conversation._id);
        setMessages(
          (conversation.messages || []).map((message, index) => ({
            id: `${conversation._id}-${index}`,
            role: message.role,
            content: message.content,
            sources: message.sources || [],
          }))
        );
        if (conversation.language) setLanguage(conversation.language);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem('nexon_language', language);
  }, [language]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (suggestion) => {
    if (loading) return;
    const question = (typeof suggestion === 'string' ? suggestion : input).trim();
    if (!question) return;

    const history = messages.slice(-20).map((message) => ({
      role: message.role,
      content: message.content.slice(0, 16000),
    }));
    setMessages((current) => [
      ...current,
      { role: 'user', content: question, id: `${Date.now()}-u` },
    ]);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('nexora_token');
      const data = await api.nexonAiChat({
        message: question,
        history,
        webSearch,
        platformSearch,
        language,
        conversationId,
      }, token);
      if (!data.success) throw new Error(data.message || 'Unable to generate a response.');
      if (data.conversationId) setConversationId(data.conversationId);
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: data.answer,
          sources: data.sources || [],
          id: `${Date.now()}-a`,
        },
      ]);
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to Nexon AI.');
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    'Help me write a modern React application.',
    'Tell me about the latest technology trends.',
    'Give me creative startup business ideas.',
    'Explain artificial intelligence in simple words.',
  ];

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#fafbff]">
      <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Go back"
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => navigate('/discover')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 hover:bg-slate-50"
            aria-label="Go to Discover"
          >
            <img src="/logo.png" alt="Nexon AI" className="h-full w-full object-contain" />
          </button>
          <div>
            <h1 className="text-sm font-extrabold text-slate-900 sm:text-lg">Nexon AI</h1>
            <p className="text-[10px] text-emerald-600">AI Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            aria-label="Response language"
            className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold"
          >
            <option value="en">🇬🇧 English</option>
            <option value="ne">🇳🇵 नेपाली</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setConversationId(null);
              setError('');
            }}
            className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white"
          >
            New Chat
          </button>
        </div>
      </header>

      <section className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <div className="w-full max-w-xl text-center">
              <img src="/logo.png" alt="Nexon AI" className="mx-auto mb-5 h-16 w-16 object-contain" />
              <h2 className="mb-7 text-2xl font-extrabold text-slate-900 sm:text-4xl">
                Meet <span className="text-indigo-600">Nexon AI</span>
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => send(prompt)}
                    className="min-h-[92px] rounded-2xl border border-slate-100 bg-white p-4 text-left text-xs font-semibold text-slate-700 shadow-sm transition hover:-translate-y-1 hover:border-indigo-200"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-5 pb-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}>
                {message.role === 'assistant' && (
                  <img src="/logo.png" alt="" className="h-9 w-9 shrink-0 rounded-xl border bg-white p-1" />
                )}
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${message.role === 'user' ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-700 shadow-sm'}`}>
                  {message.role === 'assistant' ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
                  ) : (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                </div>
                {message.role === 'user' && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                    <UserRound size={18} />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
                Nexon AI is thinking...
              </div>
            )}
            {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div ref={endRef} />
          </div>
        )}
      </section>

      <footer className="shrink-0 border-t border-slate-100 bg-white px-3 py-3">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 p-2">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
              maxLength={4000}
              rows={1}
              placeholder="Message Nexon AI..."
              className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => setWebSearch((current) => !current)}
              className={`flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold ${webSearch ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}
              title="Toggle web search"
            >
              <Globe size={14} /> Web
            </button>
            <button
              type="button"
              onClick={() => setPlatformSearch((current) => !current)}
              className={`flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold ${platformSearch ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}
              title="Toggle Nexora search"
            >
              <Sparkles size={14} /> Nexora
            </button>
            <button
              type="button"
              onClick={() => send()}
              disabled={!input.trim() || loading}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white disabled:bg-slate-200"
              aria-label="Send message"
            >
              {loading ? <Square size={14} fill="currentColor" /> : <ArrowUp size={18} />}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
