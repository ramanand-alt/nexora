import { useEffect, useRef, useState } from 'react';
import { Check, X, Loader2, Sparkles } from 'lucide-react';
import { api } from '../lib/api';

const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

export default function UsernameInput({
  value,
  onChange,
  token,
  disabled = false,
  placeholder = 'yourname',
}) {
  const [checking, setChecking] = useState(false);
  const [available, setAvailable] = useState(null);
  const [reason, setReason] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const username = (value || '').trim().toLowerCase();
      if (!username) {
        setAvailable(null);
        setReason(null);
        return;
      }
      if (!USERNAME_RE.test(username)) {
        setAvailable(false);
        setReason('format');
        return;
      }
      setChecking(true);
      try {
        const response = await api.checkUsername(username, token);
        setAvailable(Boolean(response?.available));
        setReason(response?.reason || null);
      } catch {
        setAvailable(null);
      } finally {
        setChecking(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [value, token]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const username = (value || '').trim().toLowerCase();
      if (username.length < 2) {
        setSuggestions([]);
        return;
      }
      try {
        const list = await api.usernameSuggestions(username, token);
        setSuggestions(Array.isArray(list) ? list : []);
      } catch {
        setSuggestions([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [value, token]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">@</span>
        <input
          type="text"
          value={value}
          onChange={(event) => {
            onChange(event.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30));
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          disabled={disabled}
          placeholder={placeholder}
          className="w-full rounded-xl border border-gray-200 py-2.5 pl-7 pr-10 text-sm outline-none focus:ring-2 focus:ring-[#00A3FF] disabled:opacity-60"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          {checking ? <Loader2 size={14} className="animate-spin text-gray-400" /> :
            available === true ? <Check size={16} className="text-emerald-500" /> :
            available === false ? <X size={16} className="text-red-500" /> : null}
        </div>
      </div>
      {available === false && !disabled && (
        <p className="mt-1 text-[11px] font-semibold text-red-600">
          {reason === 'format' ? '3–30 characters; letters, numbers, dots, underscores only' : 'That username is taken'}
        </p>
      )}
      {available === true && !disabled && (
        <p className="mt-1 text-[11px] font-semibold text-emerald-600">@{value} is available</p>
      )}
      {showSuggestions && !disabled && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg">
          <p className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400"><Sparkles size={10} /> Suggested usernames</p>
          {suggestions.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => { onChange(suggestion); setShowSuggestions(false); }} className="flex w-full items-center justify-between px-3 py-2 text-sm text-gray-800 hover:bg-gray-50">
              <span>@{suggestion}</span><Check size={13} className="text-emerald-500" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
