import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const VoiceWakeContext = createContext(null);

const WAKE_PATTERNS = [
  /\bhi\s+nexo\b/i,
  /\bhey\s+nexo\b/i,
  /\bhi\s+nexon\b/i,
  /\bhey\s+nexon\b/i,
  /\bnekjo\b/i,
  /\bnejo\b/i,
  /\bnexora\b/i,
];

export function VoiceWakeProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [wakeEnabled, setWakeEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('nexon_wake_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return false; // Ignore storage restrictions.
    }
  });
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState('unknown');
  const recognitionRef = useRef(null);
  const wakeEnabledRef = useRef(wakeEnabled);
  const locationRef = useRef(location.pathname);
  const lastWakeAtRef = useRef(0);

  useEffect(() => {
    wakeEnabledRef.current = wakeEnabled;
  }, [wakeEnabled]);

  useEffect(() => {
    locationRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    try {
      localStorage.setItem('nexon_wake_enabled', String(wakeEnabled));
    } catch {
      // Ignore storage restrictions.
    }
  }, [wakeEnabled]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSupported(Boolean(SpeechRecognition));
  }, []);

  useEffect(() => {
    if (!supported || !wakeEnabled) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore recognition cleanup errors.
      }
      recognitionRef.current = null;
      return undefined;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const text = event.results[index][0]?.transcript || '';
        if (!WAKE_PATTERNS.some((pattern) => pattern.test(text))) continue;

        const now = Date.now();
        if (now - lastWakeAtRef.current < 3000) continue;
        lastWakeAtRef.current = now;

        if (locationRef.current === '/nexon-ai') continue;
        navigate('/nexon-ai?voice=1');
        break;
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setPermission('denied');
        setWakeEnabled(false);
      }
    };

    recognition.onend = () => {
      if (wakeEnabledRef.current) {
        try {
          recognition.start();
        } catch {
          // The browser may already be restarting recognition.
        }
      }
    };

    try {
      recognition.start();
      setPermission('granted');
    } catch {
      setPermission('unknown');
    }

    recognitionRef.current = recognition;
    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore recognition cleanup errors.
      }
      recognitionRef.current = null;
    };
  }, [supported, wakeEnabled, navigate]);

  return (
    <VoiceWakeContext.Provider
      value={{ wakeEnabled, setWakeEnabled, supported, permission }}
    >
      {children}
    </VoiceWakeContext.Provider>
  );
}

export function useVoiceWake() {
  const context = useContext(VoiceWakeContext);
  if (!context) throw new Error('useVoiceWake must be used inside VoiceWakeProvider');
  return context;
}
