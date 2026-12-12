import { useState } from 'react';
import api, { getErrorMessage, setAccessToken } from '../../../shared/services/client';
import { Icon, Spinner } from '../../../shared/components/ui';
import { IMG } from '../../../shared/data/assets';
import { JOURNEY, STORY } from '../data/auth.data';
import GoogleSignInButton, { GOOGLE_CLIENT_ID } from '../components/GoogleSignInButton';
import '../styles/auth.css';

const empty = { name: '', email: '', password: '', otp: '', newPassword: '' };

const COPY = {
  register: { title: 'Create your account', sub: 'Register to start your Initial Test and ISSB preparation.', button: 'Create account' },
  'verify-register': { title: 'Verify your email', sub: 'Enter the six-digit code we sent to your email.', button: 'Verify email' },
  login: { title: 'Welcome back', sub: 'Sign in to continue your preparation.', button: 'Sign in' },
  forgot: { title: 'Forgot password', sub: 'Enter your registered email and we will send a reset code.', button: 'Send reset code' },
  reset: { title: 'Reset password', sub: 'Enter the code from your email and choose a new password.', button: 'Reset password' }
};

// Label + leading icon wrapper; `extra` sits at the right of the label row (e.g. "Forgot password?").
function Field({ id, label, icon, extra, children }) {
  return (
    <div className="ax-field">
      <div className="ax-label-row">
        <label htmlFor={id}>{label}</label>
        {extra}
      </div>
      <div className="ax-control">
        <span className="ax-control-icon"><Icon name={icon} size={17} /></span>
        {children}
      </div>
    </div>
  );
}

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

export default function AuthPage({ onAuthenticated, initialNotice = '', onHome }) {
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
      if (data?.code === 'USE_GOOGLE_SIGNIN') setForm(prev => ({ ...prev, password: '' }));
    } finally {
      setBusy(false);
    }
  }

  // Google returned an ID token: the backend verifies it and starts a normal CadetX session.
  async function googleSignIn(credential) {
    setNotice(''); setError(''); setNotFound(false); setBusy(true);
    try {
      const { data } = await api.post('/auth/google', { credential });
      setAccessToken(data.accessToken);
      onAuthenticated(data.user);
    } catch (err) {
      setError(getErrorMessage(err, 'Google sign-in failed. Please try again.'));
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
  const story = STORY[mode === 'register' || mode === 'verify-register' ? 'join' : 'return'];
  const isEntry = mode === 'login' || mode === 'register';

  return (
    <main className="ax">
      {/* ---------- Left: photo story (hidden on small screens, shown as a banner) ---------- */}
      <aside className="ax-hero" aria-hidden="true">
        {Object.entries(STORY).map(([key, item]) => (
          <img key={key} src={item.image} alt="" className={`ax-hero-img${item === story ? ' is-active' : ''}`} />
        ))}
        <div className="ax-hero-scrim" />

        <div className="ax-hero-top">
          <span className="ax-brand">
            <img src={IMG.logo} alt="CadetX" />
          </span>
        </div>

        <div className="ax-hero-copy" key={story.title}>
          <span className="ax-eyebrow">PMA Long Course · ISSB Preparation</span>
          <h1>{story.title}</h1>
          <p>{story.text}</p>
        </div>

        <ol className="ax-journey">
          {JOURNEY.map((step, i) => (
            <li key={step.label}>
              <img src={step.image} alt="" />
              <span><small>Stage {String(i + 1).padStart(2, '0')}</small>{step.label}</span>
            </li>
          ))}
        </ol>
      </aside>

      {/* ---------- Right: form ---------- */}
      <section className="ax-panel">
        <div className="ax-panel-top">
          {onHome && (
            <button type="button" className="ax-home" onClick={onHome}>
              <span aria-hidden="true">←</span> Back to home
            </button>
          )}
        </div>

        <div className="ax-form-wrap">
          {isEntry && (
            <div className="ax-tabs" role="tablist" aria-label="Account">
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'is-on' : ''} onClick={() => go('login')}>Sign in</button>
              <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'is-on' : ''} onClick={() => go('register')}>Create account</button>
            </div>
          )}

          <div key={mode} className="ax-form-anim">
            {!isEntry && <span className="ax-step-badge"><Icon name={mode === 'forgot' ? 'lock' : 'mail'} size={20} /></span>}
            <h2>{copy.title}</h2>
            <p className="ax-sub">
              {copy.sub}
              {mode === 'verify-register' && form.email && <> Sent to <strong>{form.email}</strong>.</>}
            </p>

            {notice && <div className="notice success" role="status">{notice}</div>}
            {error && (
              <div className="notice error" role="alert">
                <span>{error}</span>
                {notFound && <button type="button" className="notice-action" onClick={() => go('register')}>Create account</button>}
              </div>
            )}

            {isEntry && GOOGLE_CLIENT_ID && <>
              <GoogleSignInButton
                text={mode === 'register' ? 'signup_with' : 'continue_with'}
                disabled={busy}
                onCredential={googleSignIn}
                onError={setError}
              />
              <div className="ax-divider"><span>or {mode === 'register' ? 'sign up' : 'sign in'} with email</span></div>
            </>}

            <form onSubmit={run} className="ax-form">
              {mode === 'register' && (
                <Field id="name" label="Full name" icon="user">
                  <input id="name" value={form.name} onChange={e => change('name', e.target.value)} placeholder="Your full name" minLength="2" maxLength="80" autoComplete="name" required />
                </Field>
              )}

              {showEmail && (
                <Field id="email" label="Email address" icon="mail">
                  <input id="email" type="email" value={form.email} onChange={e => change('email', e.target.value)} placeholder="you@example.com" autoComplete="email" required />
                </Field>
              )}

              {(mode === 'register' || mode === 'login') && (
                <Field id="password" label="Password" icon="lock"
                  extra={mode === 'login' && <button type="button" className="ax-inline-link" onClick={() => go('forgot')}>Forgot password?</button>}>
                  <PasswordInput id="password" value={form.password} onChange={e => change('password', e.target.value)}
                    placeholder={mode === 'register' ? 'At least 8 characters, with a letter and a number' : 'Your password'}
                    minLength={mode === 'register' ? 8 : 1} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
                </Field>
              )}

              {(mode === 'verify-register' || mode === 'reset') && (
                <Field id="otp" label="Six-digit code" icon="shield">
                  <input id="otp" className="otp" inputMode="numeric" autoComplete="one-time-code" maxLength="6" pattern="[0-9]{6}"
                    value={form.otp} onChange={e => change('otp', e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" required />
                </Field>
              )}

              {mode === 'reset' && (
                <Field id="newPassword" label="New password" icon="lock">
                  <PasswordInput id="newPassword" value={form.newPassword} onChange={e => change('newPassword', e.target.value)}
                    placeholder="At least 8 characters, with a letter and a number" minLength={8} autoComplete="new-password" />
                </Field>
              )}

              <button className="btn primary full ax-submit" disabled={busy}>
                {busy && <Spinner size={14} />}
                {busy ? 'Please wait…' : <>{copy.button} <Icon name="arrow" size={16} /></>}
              </button>
            </form>

            <div className="ax-links">
              {mode === 'login' && <span>New to CadetX? <button type="button" onClick={() => go('register')}>Create an account</button></span>}
              {mode === 'register' && <span>Already registered? <button type="button" onClick={() => go('login')}>Sign in</button></span>}
              {mode === 'verify-register' && <>
                <span>Didn&apos;t get it? <button type="button" onClick={resend}>Resend code</button></span>
                <button type="button" onClick={() => go('register')}>Back to registration</button>
              </>}
              {mode === 'forgot' && <button type="button" onClick={() => go('login')}>← Back to sign in</button>}
              {mode === 'reset' && <>
                <span>Didn&apos;t get it? <button type="button" onClick={resend}>Resend code</button></span>
                <button type="button" onClick={() => go('login')}>Back to sign in</button>
              </>}
            </div>
          </div>
        </div>

        <p className="ax-trust">
          <Icon name="shield" size={14} />
          Email-verified accounts · secure sessions · automatic sign-out after inactivity
        </p>
      </section>
    </main>
  );
}
