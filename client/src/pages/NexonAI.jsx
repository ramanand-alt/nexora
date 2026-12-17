import { useState } from 'react';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mic } from 'lucide-react';
// import NexonChatApp from '../features/nexon-ai/App';
import VoiceAssistant from '../components/nexon-ai/VoiceAssistant';
import { useAuth } from '../context/AuthContext';

export default function NexonAI() {
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const token = localStorage.getItem('nexora_token');

  useEffect(() => {
    if (searchParams.get('voice') === '1') setVoiceOpen(true);
  }, [searchParams]);

  return (
    <>
      <NexonChatApp />
      <button
        type="button"
        onClick={() => setVoiceOpen(true)}
        className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#00A3FF] to-[#0055FF] text-white shadow-xl"
        aria-label="Open voice assistant"
      >
        <Mic size={22} />
      </button>
      {voiceOpen && (
        <VoiceAssistant
          token={token}
          user={user}
          onClose={() => setVoiceOpen(false)}
        />
      )}
    </>
  );
}
