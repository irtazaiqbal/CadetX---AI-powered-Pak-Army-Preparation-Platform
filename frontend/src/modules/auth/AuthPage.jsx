import { useState } from 'react';
import api, { getErrorMessage, setAccessToken } from '../../api/client';
import { IMG } from '../../shared/assets';
import { Spinner } from '../../shared/ui';

const empty = { name: '', email: '', password: '', otp: '', newPassword: '' };

const COPY = {
  register: { title: 'Create your account', sub: 'Register to start your Initial Test and ISSB preparation.', button: 'Create account' },
  'verify-register': { title: 'Verify your email', sub: 'Enter the six-digit code we sent to your email.', button: 'Verify email' },
  login: { title: 'Welcome back', sub: 'Sign in to continue your preparation.', button: 'Sign in' },
  forgot: { title: 'Forgot password', sub: 'Enter your registered email and we will send a reset code.', button: 'Send reset code' },
  reset: { title: 'Reset password', sub: 'Enter the code from your email and choose a new password.', button: 'Reset password' }
};

const MODULES = [
  { title: 'Verbal Intelligence', sub: 'Analogies & logic', image: IMG.sections.verbal },
  { title: 'Non-Verbal', sub: 'Patterns & spatial', image: IMG.sections.nonverbal },
  { title: 'Academic & GK', sub: 'Math, sciences & affairs', image: IMG.sections.academic },
  { title: 'ISSB & Training', sub: 'PFT, medical & board prep', image: IMG.sections.gk }
];

function PasswordInput({ id, value, onChange, placeholder, minLength, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange}
        placeholder={placeholder} minLength={minLength} autoComplete={autoComplete} required />
      <button type="button" className="pw-toggle" onClick={() => setShow(s => !s)}>{show ? 'Hide' : 'Show'}</button>
    </div>
  );
}

export default function AuthPage({ onAuthenticated, initialNotice = '' }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(empty);
  const [notice, setNotice] = useState(initialNotice);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);

  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  function go(next, keepMessages = false) {
    setMode(next);
    setNotFound(false);
    if (!keepMessages) { setNotice(''); setError(''); }
  }

  async function run(event) {
    event.preventDefault();
    setNotice(''); setError(''); setNotFound(false); setBusy(true);
    try {
      if (mode === 'register') {
        const { data } = await api.post('/auth/register', { name: form.name, email: form.email, password: form.password });
        setMode('verify-register');
        setNotice(data.message);
      } else if (mode === 'verify-register') {
        const { data } = await api.post('/auth/verify-otp', { email: form.email, otp: form.otp, purpose: 'register' });
        setAccessToken(data.accessToken);
        onAuthenticated(data.user);
      } else if (mode === 'login') {
        const { data } = await api.post('/auth/login', { email: form.email, password: form.password });
        setAccessToken(data.accessToken);
        onAuthenticated(data.user);
      } else if (mode === 'forgot') {
        const { data } = await api.post('/auth/forgot-password', { email: form.email });
        setMode('reset');
        setNotice(data.message);
      } else if (mode === 'reset') {
        const { data } = await api.post('/auth/reset-password', { email: form.email, otp: form.otp, newPassword: form.newPassword });
        setForm(prev => ({ ...prev, otp: '', newPassword: '', password: '' }));
        setMode('login');
        setNotice(data.message);
      }
    } catch (err) {
      const data = err.response?.data;
      setError(getErrorMessage(err));
      if (data?.code === 'ACCOUNT_NOT_FOUND') setNotFound(true);
      if (data?.code === 'EMAIL_NOT_VERIFIED') setMode('verify-register');
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setNotice(''); setError(''); setNotFound(false);
    try {
      const purpose = mode === 'reset' ? 'reset' : 'register';
      const { data } = await api.post('/auth/resend-otp', { email: form.email, purpose });
      setNotice(data.message);
    } catch (err) {
      const data = err.response?.data;
      setError(getErrorMessage(err, 'Could not resend the code.'));
      if (data?.code === 'ACCOUNT_NOT_FOUND') setNotFound(true);
    }
  }

  const copy = COPY[mode];
  const showEmail = mode !== 'verify-register' || !form.email;

  return (
    <main className="auth">
      <section className="auth-hero">
        <img className="auth-hero-media" src={IMG.hero} alt="" />
        <div className="auth-hero-scrim" />

        <div className="auth-brand">
          <img src={IMG.emblem} alt="" width="30" height="30" />
          <span>CadetX</span>
          <span className="auth-brand-tag"><span className="live-dot" />Candidate Portal</span>
        </div>

        <div className="auth-copy">
          <span className="auth-eyebrow">PMA Initial Test &amp; ISSB Preparation</span>
          <h1>Structured preparation for Pakistan Army officer selection.</h1>
          <p>Review verified practice material, complete sectional assessments, and track readiness across every Initial Test discipline.</p>

          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview-head">
              <span>Assessment Curriculum</span>
              <span>4 Core Sections</span>
            </div>
            <div className="auth-preview-grid">
              {MODULES.map(item => (
                <div key={item.title} className="auth-preview-item">
                  <img className="auth-preview-thumb" src={item.image} alt="" />
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="auth-foot">
          <span>CadetX Assessment System</span>
          <span>Secure OTP-Verified Access</span>
        </div>
      </section>

      <section className="auth-side">
        <div className="auth-card">
          <div className="auth-brand-mobile">
            <img src={IMG.emblem} alt="" width="28" height="28" />
            <span>CadetX</span>
          </div>

          <div key={mode} className="auth-form-anim">
            <h2>{copy.title}</h2>
            <p className="auth-sub">{copy.sub}</p>

            {notice && <div className="notice success" role="status">{notice}</div>}
            {error && (
              <div className="notice error" role="alert">
                <span>{error}</span>
                {notFound && <button type="button" className="notice-action" onClick={() => go('register')}>Create account</button>}
              </div>
            )}

            <form onSubmit={run}>
              {mode === 'register' && <>
                <label htmlFor="name">Full name</label>
                <input id="name" value={form.name} onChange={e => change('name', e.target.value)} placeholder="Your full name" minLength="2" maxLength="80" autoComplete="name" required />
              </>}

              {showEmail && <>
                <label htmlFor="email">Email address</label>
                <input id="email" type="email" value={form.email} onChange={e => change('email', e.target.value)} placeholder="you@example.com" autoComplete="email" required />
              </>}

              {(mode === 'register' || mode === 'login') && <>
                <label htmlFor="password">Password</label>
                <PasswordInput id="password" value={form.password} onChange={e => change('password', e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters, with a letter and a number' : 'Your password'}
                  minLength={mode === 'register' ? 8 : 1} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
              </>}

              {(mode === 'verify-register' || mode === 'reset') && <>
                <label htmlFor="otp">Six-digit code</label>
                <input id="otp" className="otp" inputMode="numeric" autoComplete="one-time-code" maxLength="6" pattern="[0-9]{6}"
                  value={form.otp} onChange={e => change('otp', e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" required />
              </>}

              {mode === 'reset' && <>
                <label htmlFor="newPassword">New password</label>
                <PasswordInput id="newPassword" value={form.newPassword} onChange={e => change('newPassword', e.target.value)}
                  placeholder="At least 8 characters, with a letter and a number" minLength={8} autoComplete="new-password" />
              </>}

              <button className="btn primary full" disabled={busy}>
                {busy && <Spinner size={14} />}
                {busy ? 'Please wait…' : copy.button}
              </button>
            </form>

            <div className="auth-links">
              {mode === 'login' && <>
                <button onClick={() => go('forgot')}>Forgot password?</button>
                <span>New here? <button onClick={() => go('register')}>Create account</button></span>
              </>}
              {mode === 'register' && <span>Already registered? <button onClick={() => go('login')}>Sign in</button></span>}
              {mode === 'verify-register' && <>
                <button onClick={resend}>Resend code</button>
                <button onClick={() => go('register')}>Back to registration</button>
              </>}
              {mode === 'forgot' && <button onClick={() => go('login')}>Back to sign in</button>}
              {mode === 'reset' && <>
                <button onClick={resend}>Resend code</button>
                <button onClick={() => go('login')}>Back to sign in</button>
              </>}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
