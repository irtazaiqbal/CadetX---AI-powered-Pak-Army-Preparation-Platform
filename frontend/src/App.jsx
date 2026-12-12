import { useEffect, useState } from 'react';
import api, { refreshSession, setAccessToken, setSessionExpiredHandler } from './shared/services/client';
import { AuthPage } from './modules/auth';
import { Dashboard } from './modules/layout';
import { LandingPage } from './modules/home';
import { Spinner } from './shared/components/ui';

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [notice, setNotice] = useState('');
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    setSessionExpiredHandler(message => {
      setAccessToken(null);
      setUser(null);
      setNotice(message || 'Your session has expired. Please sign in again.');
      setShowAuth(true);
    });

    let active = true;
    refreshSession()
      .then(data => { if (active) setUser(data.user); })
      .catch(err => {
        if (!active) return;
        const code = err?.response?.data?.code;
        if (code === 'SESSION_EXPIRED') {
          setNotice(err.response.data?.message || 'Your session has expired. Please sign in again.');
          setShowAuth(true);
        }
      })
      .finally(() => { if (active) setBooting(false); });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    let lastActivity = Date.now();
    let idleTimer = null;

    const expireForInactivity = async () => {
      try { await api.post('/auth/logout'); } catch (_) { /* ignore */ }
      setAccessToken(null);
      setUser(null);
      setNotice('Your session expired due to inactivity. Please sign in again.');
      setShowAuth(true);
    };

    const resetIdle = () => {
      lastActivity = Date.now();
      clearTimeout(idleTimer);
      idleTimer = setTimeout(expireForInactivity, IDLE_TIMEOUT_MS);
    };

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastActivity >= IDLE_TIMEOUT_MS) {
        expireForInactivity();
        return;
      }
      api.get('/auth/me').catch(err => {
        if (err?.response?.status === 401) {
          setAccessToken(null);
          setUser(null);
          setNotice(err.response.data?.message || 'Your session has expired. Please sign in again.');
          setShowAuth(true);
        }
      });
    };

    resetIdle();
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(ev => window.addEventListener(ev, resetIdle, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimeout(idleTimer);
      events.forEach(ev => window.removeEventListener(ev, resetIdle));
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user]);

  async function logout() {
    try { await api.post('/auth/logout'); } catch (_) { /* clear local state even if the request fails */ }
    setAccessToken(null);
    setUser(null);
    setNotice('');
    setShowAuth(false);
  }

  if (booting) {
    return (
      <div className="boot" role="status">
        <Spinner size={24} />
        <span>Loading CadetX…</span>
      </div>
    );
  }

  if (user) return <Dashboard user={user} onLogout={logout} />;
  if (!showAuth) return <LandingPage onGetStarted={() => { setNotice(''); setShowAuth(true); }} />;

  return (
    <AuthPage
      key={notice}
      onAuthenticated={setUser}
      initialNotice={notice}
      onHome={() => { setNotice(''); setShowAuth(false); }}
    />
  );
}
