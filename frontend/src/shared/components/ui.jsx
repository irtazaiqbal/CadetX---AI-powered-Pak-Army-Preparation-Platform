import { useEffect, useState } from 'react';
import { initialsFor } from '../data/assets';

const PATHS = {
  home: 'M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6h-5v6H4a1 1 0 01-1-1z',
  practice: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 5h6M9 12h6M9 16h4',
  chart: 'M4 20V11M10 20V5M16 20v-8M21 20H3',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 20a7 7 0 0114 0',
  users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16.5 4.5a3.5 3.5 0 010 6.5M18.5 15c2 .6 3 2.1 3 5',
  file: 'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h4',
  review: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8.5 12.2l2.4 2.4 4.8-5.2',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7.5V12l3 1.8',
  logout: 'M9 4H5a1 1 0 00-1 1v14a1 1 0 001 1h4M16 17l5-5-5-5M21 12H9',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  chevron: 'M9 6l6 6-6 6',
  flame: 'M12 3c1.2 3.8 5 5.2 5 9.8a5 5 0 01-10 0c0-2 .9-3.2 2-4.2 0 1.8.9 2.8 2 2.8 0-2.6-.9-5.4 1-8.4z',
  target: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  refresh: 'M20 11a8 8 0 10-2.2 5.5M20 4v7h-7',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  shield: 'M12 3l7.5 3v5.8c0 4.8-3.2 7.9-7.5 9.2-4.3-1.3-7.5-4.4-7.5-9.2V6z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  book: 'M4 5.5A2.5 2.5 0 016.5 3H20v16H6.5A2.5 2.5 0 004 21.5zM4 5.5v16M8 7.5h8M8 11.5h5',
  grid: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3.5 12h17M12 3a13.5 13.5 0 010 18M12 3a13.5 13.5 0 000 18',
  layers: 'M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5',
  upload: 'M12 16V4M7.5 8.5L12 4l4.5 4.5M4 17v2a1 1 0 001 1h14a1 1 0 001-1v-2',
  mail: 'M4 6h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zM3.5 7l8.5 6 8.5-6',
  lock: 'M6.5 11h11a1 1 0 011 1v7a1 1 0 01-1 1h-11a1 1 0 01-1-1v-7a1 1 0 011-1zM8.5 11V8a3.5 3.5 0 017 0v3'};

export function Icon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] || PATHS.file} />
    </svg>
  );
}

export function Spinner({ size = 15 }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />;
}

export function AnimatedNumber({ value }) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : null;
  const [display, setDisplay] = useState(numeric ?? value);

  useEffect(() => {
    if (numeric === null) {
      setDisplay(value);
      return;
    }
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || numeric === 0) {
      setDisplay(numeric);
      return;
    }
    let raf = 0;
    const duration = 420;
    const start = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(numeric * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [numeric, value]);

  return <>{numeric === null ? value : display}</>;
}

// Shows the user's Google profile photo when there is one; otherwise (or if the image fails to load) initials.
export function Avatar({ user, size = 38, ring = false }) {
  const roleTone = user?.role === 'admin' ? 'admin' : user?.role === 'reviewer' ? 'reviewer' : 'candidate';
  const fontSize = Math.max(11, Math.round(size * 0.36));
  const [failedUrl, setFailedUrl] = useState(null);
  const photo = user?.avatarUrl && user.avatarUrl !== failedUrl ? user.avatarUrl : null;
  return (
    <span
      className={`avatar avatar--${roleTone}${ring ? ' ring' : ''}${photo ? ' has-photo' : ''}`}
      style={{ width: size, height: size, fontSize }}
      aria-hidden="true"
    >
      {photo
        ? <img src={photo} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setFailedUrl(photo)} />
        : initialsFor(user?.name, user?.email)}
    </span>
  );
}

export function Stat({ label, value, note, icon }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon"><Icon name={icon} size={16} /></span>
      </div>
      <div className="stat-value">
        {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
      </div>
      <div className="stat-note">{note}</div>
    </div>
  );
}

export function Empty({ title, text, icon = 'file', children }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={20} /></div>
      <h4>{title}</h4>
      <p>{text}</p>
      {children}
    </div>
  );
}

export function Pill({ tone = 'neutral', children }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

// Marks a screen that is laid out now and gets its logic in the next phase.
export function NextPhase({ children = 'Arrives in the next phase' }) {
  return <span className="next-phase">{children}</span>;
}
