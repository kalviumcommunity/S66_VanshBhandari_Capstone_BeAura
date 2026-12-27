import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

let gsiScriptPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window !== 'undefined' && window.google?.accounts?.id) {
    return Promise.resolve(true);
  }
  if (gsiScriptPromise) return gsiScriptPromise;
  gsiScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      gsiScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return gsiScriptPromise;
}

export default function GoogleSignInButton({ onError, text = 'continue_with' }) {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    let active = true;

    loadGoogleIdentityScript().then((loaded) => {
      if (!active || !loaded || !window.google?.accounts?.id || !containerRef.current) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          if (!credential) {
            onError?.('Google Sign-In did not return a credential.');
            return;
          }
          setBusy(true);
          onError?.('');
          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          try {
            const res = await fetch(`${API_URL}/api/auth/google`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || 'Google Sign-In failed');
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            navigate('/user-dashboard');
          } catch (err) {
            onError?.(err.message || 'Google Sign-In failed');
          } finally {
            setBusy(false);
          }
        }
      });

      containerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text,
        width: 320
      });
    });

    return () => {
      active = false;
    };
  }, [clientId, navigate, onError, text]);

  if (!clientId) return null;

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-on-surface-variant/70">
        <span className="h-px flex-1 bg-outline-variant/30" />
        <span>or</span>
        <span className="h-px flex-1 bg-outline-variant/30" />
      </div>
      <div className={`flex justify-center ${busy ? 'opacity-60 pointer-events-none' : ''}`}>
        <div ref={containerRef} />
      </div>
    </div>
  );
}
