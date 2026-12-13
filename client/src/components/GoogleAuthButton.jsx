import { useEffect, useRef, useState } from 'react';
import { googleLogin } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../utils/formatters';

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function GoogleLogo() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function GoogleAuthButton({ onSuccess, onError, disabled = false }) {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const gisButtonRef = useRef(null);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const handleCredentialResponse = async (response) => {
    if (!response?.credential) {
      onError?.('Google authentication did not return a valid credential.');
      return;
    }

    setLoading(true);
    onError?.('');
    try {
      const result = await googleLogin(response.credential);
      const { user, token } = result.data;
      login(user, token);
      onSuccess?.(user);
    } catch (err) {
      onError?.(extractErrorMessage(err, 'Google authentication failed.'));
    } finally {
      setLoading(false);
    }
  };

  const callbackRef = useRef(handleCredentialResponse);
  callbackRef.current = handleCredentialResponse;

  useEffect(() => {
    if (!clientId) return undefined;

    let cancelled = false;

    const initGis = () => {
      if (cancelled || !window.google?.accounts?.id || !gisButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (res) => callbackRef.current(res),
      });
      gisButtonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(gisButtonRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        width: gisButtonRef.current.parentElement?.offsetWidth || 360,
      });
      setGisReady(true);
    };

    if (window.google?.accounts?.id) {
      initGis();
      return () => {
        cancelled = true;
      };
    }

    let script = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = GIS_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onErrorLoad = () => {
      if (!cancelled) setScriptFailed(true);
    };

    script.addEventListener('load', initGis);
    script.addEventListener('error', onErrorLoad);
    return () => {
      cancelled = true;
      script.removeEventListener('load', initGis);
      script.removeEventListener('error', onErrorLoad);
    };
  }, [clientId]);

  const handleFallbackClick = () => {
    if (disabled || loading) return;
    if (!clientId) {
      onError?.('Google Sign-In is not configured (missing VITE_GOOGLE_CLIENT_ID).');
      return;
    }
    if (scriptFailed) {
      onError?.('Unable to load Google Sign-In script. Please check your network connection.');
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      onError?.('Google Sign-In service is still loading. Please try again.');
    }
  };

  const isDisabled = disabled || loading;

  return (
    <div className="space-y-3">
      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-line" />
        <span className="mx-3 shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">
          or continue with
        </span>
        <div className="flex-grow border-t border-line" />
      </div>

      <div
        ref={gisButtonRef}
        data-testid="google-gis-container"
        className={`${gisReady ? 'flex justify-center' : 'hidden'} ${isDisabled ? 'pointer-events-none opacity-60' : ''}`}
      />

      {!gisReady && (
        <button
          type="button"
          onClick={handleFallbackClick}
          disabled={isDisabled}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-ink px-4 py-3 text-sm font-semibold text-snow transition hover:border-white/30 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <GoogleLogo />
          )}
          <span>{loading ? 'Connecting with Google...' : 'Continue with Google'}</span>
        </button>
      )}
    </div>
  );
}
