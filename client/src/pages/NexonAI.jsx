import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Mic, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

import ChatHeader from '../components/ChatHeader';
import ChatInput from '../components/ChatInput';
import ChatMessage from '../components/ChatMessage';
import TypingIndicator from '../components/TypingIndicator';
import WelcomeScreen from '../components/WelcomeScreen';
// import VoiceAssistant from '../components/nexon-ai/VoiceAssistant';

export default function NexonAI() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const token = localStorage.getItem('nexora_token');

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [webSearch, setWebSearch] = useState(false);
  const [platformSearch, setPlatformSearch] = useState(true);
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem('nexon_language') || 'en'; } catch { return 'en'; }
  });
  const [error, setError] = useState('');
  const [voiceOpen, setVoiceOpen] = useState(false);

  const controllerRef = useRef(null);
  const messagesRef = useRef(messages);
  const bottomRef = useRef(null);
  const loadingRef = useRef(false);

  useEffect(() => {
    try { localStorage.setItem('nexon_language', language); } catch { /* ignore */ }
  }, [language]);

  useEffect(() => { messagesRef.current = messages; }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (params.get('voice') === '1') setVoiceOpen(true);
  }, [params]);

  const stopGenerating = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    loadingRef.current = false;
    setLoading(false);
  }, []);

  const newChat = useCallback(() => {
    stopGenerating();
    setMessages([]);
    setInput('');
    setError('');
    setWebSearch(false);
    setPlatformSearch(true);
  }, [stopGenerating]);

  const requestAnswer = useCallback(async ({ question, history, useWeb, usePlatform, lang }) => {
    const controller = new AbortController();
    controllerRef.current = controller;
    loadingRef.current = true;
    setLoading(true);
    setError('');

    try {
      const data = await api.nexonAiChat(
        {
          message: question,
          history,
          webSearch: useWeb,
          platformSearch: usePlatform,
          language: lang,
          signal: controller.signal,
        },
        token
      );

      if (controller.signal.aborted) return;
      if (!data.success) throw new Error(data.message || 'Something went wrong.');

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + Math.random(),
          role: 'assistant',
          content: data.answer,
          sources: data.sources || [],
        },
      ]);
    } catch (err) {
      if (err.name === 'AbortError') return;
      const message = err?.message || 'Unable to connect to Nexon AI. Please try again.';
      setError(
        message === 'Invalid conversation context.'
          ? 'Conversation got too long. Please start a new chat.'
          : message
      );
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, [token]);

  const handleSend = useCallback(async (suggestion) => {
    if (loadingRef.current) return;
    const raw = typeof suggestion === 'string' ? suggestion : input;
    const question = raw.trim();
    if (!question) return;

    const current = messagesRef.current;
    const history = current.slice(-20).map((m) => ({
      role: m.role,
      content: m.content.length > 16000 ? m.content.slice(0, 16000) + '…' : m.content,
    }));

    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), role: 'user', content: question },
    ]);
    setInput('');

    await requestAnswer({
      question,
      history,
      useWeb: webSearch,
      usePlatform: platformSearch,
      lang: language,
    });
  }, [input, webSearch, platformSearch, language, requestAnswer]);

  const handleRegenerate = useCallback(async () => {
    if (loadingRef.current) return;
    const current = messagesRef.current;
    if (current.length < 2) return;

    const lastUserIdx = current.findLastIndex((m) => m.role === 'user');
    if (lastUserIdx < 0) return;
    const lastUser = current[lastUserIdx];

    const history = current.slice(0, lastUserIdx).slice(-20).map((m) => ({
      role: m.role,
      content: m.content.length > 16000 ? m.content.slice(0, 16000) + '…' : m.content,
    }));

    setMessages(current.slice(0, lastUserIdx + 1));

    await requestAnswer({
      question: lastUser.content,
      history,
      useWeb: webSearch,
      usePlatform: platformSearch,
      lang: language,
    });
  }, [webSearch, platformSearch, language, requestAnswer]);

  const isEmpty = messages.length === 0;

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-white">
      <main className="relative flex h-full min-w-0 flex-1 flex-col">
        {/* Header */}
        <div className="shrink-0">
          <ChatHeader
            onNewChat={newChat}
            language={language}
            setLanguage={setLanguage}
          />
        </div>

        {/* Chat area */}
        <section className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden chat-scroll">
          {isEmpty ? (
            <div className="flex h-full items-center justify-center">
              <WelcomeScreen onSuggestion={handleSend} />
            </div>
          ) : (
            <div className="mx-auto w-full max-w-4xl px-3 pt-6 pb-6 sm:px-7 sm:pt-8 sm:pb-10">
              {messages.map((message, index) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  onRegenerate={handleRegenerate}
                  isLastAssistant={
                    message.role === 'assistant' &&
                    index === messages.length - 1 &&
                    !loading
                  }
                />
              ))}

              {loading && <TypingIndicator />}

              {error && (
                <div className="my-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <div className="flex-1">
                    <p className="font-semibold">Unable to generate response</p>
                    <p className="mt-1 text-xs leading-5">{error}</p>
                  </div>
                  <button onClick={() => setError('')} className="rounded-lg p-1 hover:bg-red-100">
                    <Trash2 size={15} />
                  </button>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </section>

        {/* Footer composer */}
        <footer className="shrink-0 border-t border-slate-100 bg-white px-3 pt-2 pb-2 sm:px-6 sm:pt-4 sm:pb-4">
          <div className="mx-auto max-w-4xl">
            <ChatInput
              value={input}
              onChange={setInput}
              onSend={handleSend}
              onStop={stopGenerating}
              loading={loading}
              webSearch={webSearch}
              setWebSearch={setWebSearch}
              platformSearch={platformSearch}
              setPlatformSearch={setPlatformSearch}
            />
          </div>
        </footer>
      </main>

      {/* Floating mic */}
      {/* <button
        onClick={() => setVoiceOpen(true)}
        className="fixed bottom-24 right-4 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-[#00A3FF] to-[#0055FF] text-white shadow-xl flex items-center justify-center"
        aria-label="Open voice assistant"
      >
        <Mic size={22} />
      </button> */}

      {/* {voiceOpen && (
        <VoiceAssistant
          token={token}
          user={user}
          onClose={() => setVoiceOpen(false)}
        />
      )} */}
    </div>
  );
}