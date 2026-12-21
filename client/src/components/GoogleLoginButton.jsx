import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const GOOGLE_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

export default function GoogleLoginButton({ text = 'continue_with', onDeactivated }) {
  const navigate = useNavigate();
  const { googleLogin } = useAuth();
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const buttonRef = useRef(null);
  const initializedRef = useRef(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCredentialResponse = useCallback(async (response) => {
    if (!response?.credential) {
      setError('Google did not return a sign-in credential.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const result = await googleLogin(response.credential);
      navigate(
        result.mandatorySinceStart && result.needsProfileCompletion
          ? '/complete-profile'
          : '/home',
        {
        replace: true,
        }
      );
    } catch (err) {
      if (err?.data?.deactivated && onDeactivated) {
        onDeactivated(err.data);
      } else {
        setError(err.message || 'Google sign-in failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [googleLogin, navigate, onDeactivated]);

  useEffect(() => {
    if (!clientId) return undefined;

    let disposed = false;
    const script = document.querySelector(`script[src="${GOOGLE_SCRIPT_URL}"]`)
      || document.createElement('script');
    const onLoad = () => {
      if (disposed || initializedRef.current) return;
      const googleIdentity = window.google?.accounts?.id;
      if (!googleIdentity || !buttonRef.current) {
        setError('Google sign-in could not be initialized.');
        return;
      }

      googleIdentity.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
      });
      googleIdentity.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        text,
        width: Math.max(200, Math.floor(buttonRef.current.getBoundingClientRect().width)),
      });
      initializedRef.current = true;
    };
    const onError = () => setError('Unable to load Google sign-in.');

    if (window.google?.accounts?.id) {
      onLoad();
    } else {
      script.addEventListener('load', onLoad);
      script.addEventListener('error', onError);
      if (!script.src) {
        script.src = GOOGLE_SCRIPT_URL;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      disposed = true;
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };
  }, [clientId, handleCredentialResponse, text]);

  return (
    <div className="w-full">
      <div
        ref={buttonRef}
        className={`min-h-10 flex justify-center ${isSubmitting ? 'pointer-events-none opacity-60' : ''}`}
        aria-busy={isSubmitting}
      />
      {isSubmitting && (
        <p className="mt-2 text-center text-xs text-gray-400">Signing in with Google...</p>
      )}
      {(error || !clientId) && (
        <p role="alert" className="mt-2 text-center text-xs text-red-300">
          {error || 'Google sign-in is not configured.'}
        </p>
      )}
    </div>
  );
}
