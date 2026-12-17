import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, X } from 'lucide-react';
import { api } from '../../lib/api';

const STATE = {
  IDLE: 'idle',
  LISTENING: 'listening',
  THINKING: 'thinking',
  SPEAKING: 'speaking',
};

export default function VoiceAssistant({ token, user, onClose }) {
  const [state, setState] = useState(STATE.IDLE);
  const [transcript, setTranscript] = useState('');
  const [answer, setAnswer] = useState('');
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState('');
  const [textFallback, setTextFallback] = useState('');
  const [continuous, setContinuous] = useState(() => {
    try {
      const saved = localStorage.getItem('nexon_auto_listen');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const recognitionRef = useRef(null);
  const stateRef = useRef(state);
  const mutedRef = useRef(muted);
  const continuousRef = useRef(continuous);

  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => {
    continuousRef.current = continuous;
    try {
      localStorage.setItem('nexon_auto_listen', String(continuous));
    } catch {
      // Ignore storage restrictions.
    }
  }, [continuous]);

  const speak = useCallback((text, onDone) => {
    if (mutedRef.current || !('speechSynthesis' in window)) {
      onDone?.();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.onend = onDone;
    utterance.onerror = onDone;
    setState(STATE.SPEAKING);
    window.speechSynthesis.speak(utterance);
  }, []);

  const ask = useCallback(async (question) => {
    if (!question.trim()) return;
    setState(STATE.THINKING);
    setStatus('Thinking...');
    setTranscript(question);
    try {
      const data = await api.nexonAiChat({
        message: question,
        history: [],
        platformSearch: true,
        language: 'en',
      }, token);
      if (data.success) {
        setAnswer(data.answer);
        setStatus('');
        speak(data.answer, () => {
          if (continuousRef.current) {
            try { recognitionRef.current?.start(); } catch { /* already started */ }
            setState(STATE.LISTENING);
            setStatus('Listening...');
          } else {
            setState(STATE.IDLE);
            setStatus('');
          }
        });
      } else {
        setStatus(data.message || 'No response');
        setState(STATE.IDLE);
      }
    } catch (error) {
      setStatus(error.message || 'Request failed');
      setState(STATE.IDLE);
    }
  }, [token, speak]);

  useEffect(() => {
    const firstName = user?.name?.trim().split(/\s+/)[0];
    const greeting = firstName
      ? `Hi ${firstName}! I'm Nexon AI. How can I help you today?`
      : "Hello! I'm Nexon AI. How can I help you today?";
    speak(greeting, () => {
      if (continuousRef.current) {
        try { recognitionRef.current?.start(); } catch { /* already started */ }
        setState(STATE.LISTENING);
        setStatus('Listening...');
      } else {
        setState(STATE.IDLE);
        setStatus('');
      }
    });
  }, [speak, user?.name]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus('Speech recognition is not supported in this browser');
      return undefined;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const text = event.results[index][0].transcript;
        if (event.results[index].isFinal) finalText += text;
        else interim += text;
      }
      if (interim) setTranscript(interim.trim());
      if (finalText) {
        const cleaned = finalText.trim();
        const lower = cleaned.toLowerCase();
        const wakeWords = ['hi nexo', 'hey nexon', 'hi nexon', 'hey nexo', 'nekjo', 'nejo', 'nexora'];
        const foundWakeWord = wakeWords.find((word) => lower.includes(word));
        if (foundWakeWord) {
          const stripped = cleaned
            .replace(new RegExp(foundWakeWord, 'i'), '')
            .replace(/^[,.\\s]+/, '')
            .trim();
          if (stripped) ask(stripped);
          else setStatus('Listening...');
        } else if (stateRef.current === STATE.LISTENING) {
          recognition.stop();
          ask(cleaned);
        }
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setStatus('Microphone permission denied');
      } else if (!['no-speech', 'aborted'].includes(event.error)) {
        setStatus(`Mic error: ${event.error}`);
      }
      setState(STATE.IDLE);
    };

    recognitionRef.current = recognition;
    return () => {
      try { recognition.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    };
  }, [ask]);

  const startListening = () => {
    setState(STATE.LISTENING);
    setStatus('Listening...');
    setTranscript('');
    setAnswer('');
    try { recognitionRef.current?.start(); } catch { /* ignore */ }
  };

  const stopListening = () => {
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    setState(STATE.IDLE);
    setStatus('');
  };

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setState(STATE.IDLE);
  };

  const submitText = (event) => {
    event.preventDefault();
    if (!textFallback.trim()) return;
    ask(textFallback.trim());
    setTextFallback('');
  };

  return (
    <div className="fixed inset-0 z-[500] flex flex-col items-center justify-between bg-gradient-to-br from-[#031A4A] via-[#0B2A6B] to-[#0055FF] p-6 text-white">
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
            <img src="/logo.png" alt="Nexon AI" className="h-7 w-7 object-contain" />
          </div>
          <div>
            <p className="text-sm font-bold">Nexon AI</p>
            <p className="text-[10px] text-white/60">Voice Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setContinuous((enabled) => !enabled)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${continuous ? 'bg-white/20' : 'bg-white/5 text-white/50'}`}
          >
            {continuous ? 'Auto-listen ON' : 'Auto-listen OFF'}
          </button>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="Close voice assistant">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex w-full max-w-lg flex-1 flex-col items-center justify-center">
        <div className={`relative h-40 w-40 rounded-full ${state === STATE.LISTENING ? 'animate-pulse' : ''}`}>
          <div className="absolute inset-0 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute inset-4 rounded-full bg-gradient-to-br from-[#00A3FF] to-[#0055FF] shadow-2xl shadow-blue-500/50" />
          <div className="absolute inset-0 flex items-center justify-center">
            <img src="/logo.png" alt="" className="h-16 w-16 object-contain" />
          </div>
        </div>
        <p className="mt-6 text-sm text-white/70">
          {status || (state === STATE.IDLE ? "Hi! I'm Nexon AI." : state)}
        </p>
        {transcript && <p className="mt-4 max-w-md text-center text-sm text-white/90">"{transcript}"</p>}
        {answer && state !== STATE.SPEAKING && (
          <div className="mt-4 max-h-40 w-full overflow-y-auto rounded-xl bg-white/5 p-3 text-xs text-white/80">
            {answer}
          </div>
        )}
      </div>

      <div className="w-full max-w-lg space-y-3">
        <form onSubmit={submitText} className="flex gap-2">
          <input
            value={textFallback}
            onChange={(event) => setTextFallback(event.target.value)}
            placeholder="Type a message..."
            className="flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm outline-none placeholder:text-white/40"
          />
          <button type="submit" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#031A4A]" aria-label="Send voice fallback message">
            <Send size={16} />
          </button>
        </form>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={state === STATE.LISTENING ? stopListening : startListening}
            className={`flex h-14 w-14 items-center justify-center rounded-full ${state === STATE.LISTENING ? 'bg-red-500' : 'bg-white text-[#031A4A]'}`}
            aria-label={state === STATE.LISTENING ? 'Stop listening' : 'Start listening'}
          >
            {state === STATE.LISTENING ? <MicOff size={22} /> : <Mic size={22} />}
          </button>
          <button
            type="button"
            onClick={() => setMuted((current) => !current)}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10"
            aria-label={muted ? 'Enable voice output' : 'Mute voice output'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          {state === STATE.SPEAKING && (
            <button type="button" onClick={stopSpeaking} className="h-11 rounded-full bg-white/20 px-4 text-xs font-bold">
              Stop speaking
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
