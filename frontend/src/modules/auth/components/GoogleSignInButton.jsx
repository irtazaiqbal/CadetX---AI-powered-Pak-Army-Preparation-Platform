import { useEffect, useRef, useState } from 'react';

// Client id from frontend/.env. When it is not set, the button (and its divider) is not shown at all.
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let scriptPromise;
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = () => { scriptPromise = null; reject(new Error('Could not load Google sign-in.')); };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

// Renders Google's official "Continue with Google" button (Google Identity Services).
// On success Google calls back with an ID token, which is passed to onCredential for the backend to verify.
export default function GoogleSignInButton({ onCredential, onError, text = 'continue_with', disabled = false }) {
  const holder = useRef(null);
  const callback = useRef(onCredential);
  const [failed, setFailed] = useState(false);
  callback.current = onCredential;

  useEffect(() => {
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !holder.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: response => callback.current(response.credential),
          ux_mode: 'popup',
          context: text === 'signup_with' ? 'signup' : 'signin'
        });
        holder.current.innerHTML = '';
        window.google.accounts.id.renderButton(holder.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text,
          logo_alignment: 'center',
          width: Math.min(400, Math.round(holder.current.getBoundingClientRect().width) || 400)
        });
      })
      .catch(err => {
        if (cancelled) return;
        setFailed(true);
        onError?.(err.message);
      });
    return () => { cancelled = true; };
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed) return null;
  return <div ref={holder} className={`ax-google${disabled ? ' is-busy' : ''}`} aria-busy={disabled} />;
}
