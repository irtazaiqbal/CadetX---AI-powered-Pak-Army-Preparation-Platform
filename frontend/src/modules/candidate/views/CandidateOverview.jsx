import { Fragment, useState } from 'react';
import { Avatar, Icon, Pill } from '../../../shared/components/ui';
import '../styles/overview.css';

/*
 * Selection & training stages shown on the Overview page.
 * IMAGES: put your pictures in  frontend/public/images/  and write the path in `image`,
 * e.g.  image: '/images/stage-initials.jpg'.  While `image` is empty a placeholder is shown.
 */
/*
 * Fitness card on the Overview page. It opens Initials at Part 2 (Physical Fitness Test).
 * IMAGE: write a path such as '/images/fitness.jpg' in FITNESS_MODULE.image (empty = placeholder).
 */
const FITNESS_MODULE = {
  image: '/images/fitness trainer.jpg',
  events: [
    { name: '1.6 km run', standard: '8 min' },
    { name: 'Push-ups', standard: '15' },
    { name: 'Sit-ups', standard: '20' },
    { name: 'Chin-ups', standard: '3' },
    { name: 'Ditch', standard: "7'4\"" }
  ]
};

const OVERVIEW_STAGES = [
  {
    step: '01',
    go: 'initials',
    title: 'Initial Selection',
    subtitle: 'Tests, PFT & initial medical',
    detail: 'Computerized Verbal, Non-Verbal and Academic MCQs at AS&RC, followed by the Physical Fitness Test, initial medical and preliminary interview.',
    tags: ['Intelligence tests', 'Academic MCQs', 'PFT', 'Interview'],
    badge: 'Active phase',
    tone: 'good',
    cta: 'Open Initials',
    image: '/images/initial.jpg'
  },
  {
    step: '02',
    go: 'issb',
    title: 'ISSB Assessment',
    subtitle: '4-day psychological & outdoor tasks',
    detail: 'Psychologist battery (WAT, TAT, SCT), GTO outdoor and command tasks, group discussion and the Deputy President interview.',
    tags: ['Psych tests', 'GTO tasks', 'Command task', 'Interview'],
    badge: 'Next stage',
    tone: 'warn',
    cta: 'View ISSB plan',
    image: '/images/issb assesment.jpg'
  },
  {
    step: '03',
    go: 'issb',
    title: 'Medical Board',
    subtitle: 'Specialist screening & merit',
    detail: 'Detailed specialist medical at CMH (eye, ENT, surgical, orthopedic) and the final GHQ merit list for recommended candidates.',
    tags: ['CMH specialists', 'Fitness clearance', 'Merit list'],
    badge: 'Clearance',
    tone: 'neutral',
    cta: 'See requirements',
    image: '/images/medical board.jpg'
  },
  {
    step: '04',
    go: 'issb',
    title: 'PMA Kakul',
    subtitle: '2-year officer training',
    detail: 'Four terms of the PMA Long Course covering drill, tactics, leadership and academics, ending with commissioning as Second Lieutenant.',
    tags: ['4 terms', 'Leadership', 'Passing-out parade'],
    badge: 'Commissioning',
    tone: 'neutral',
    cta: 'Explore training',
    image: '/images/pma kakul.jpg'
  }
];

function LockIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 018 0v4" />
    </svg>
  );
}

function ImageSlot({ src, label }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return <img className="ov-media-img" src={src} alt={label} loading="lazy" onError={() => setFailed(true)} />;
  }
  return (
    <div className="ov-placeholder" aria-label={`${label} image placeholder`}>
      <Icon name="grid" size={22} />
      <span>Image placeholder</span>
    </div>
  );
}

export default function CandidateOverview({ user, summary, assessment, locked = false, go }) {
  const first = user?.name?.split(' ')[0] || 'Candidate';
  const eligStatus = assessment?.computed?.overallStatus;
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="ov">
      {/* ---------- Hero ---------- */}
      <section className="ov-hero">
        <div className="ov-hero-mark" aria-hidden="true"><Icon name="shield" size={260} /></div>

        <div className="ov-hero-copy">
          <span className="ov-kicker"><span className="ov-kicker-dot" />Pakistan Army Officer Training Portal</span>
          <h2 className="ov-title">Welcome back, {first}</h2>
          <p className="ov-lead">
            Continue your preparation for the officer selection stages — from Initials at AS&amp;RC to commissioning at PMA Kakul.
          </p>

          <div className="ov-actions">
            <button type="button" className="btn brass has-arrow ov-btn" onClick={() => go('initials')}>
              Open Initials <Icon name="arrow" size={16} />
            </button>
            <button type="button" className="btn ov-btn ov-btn-outline" onClick={() => go('eligibility')}>
              {eligStatus ? `Eligibility: ${eligStatus}` : 'Run Eligibility Check'}
            </button>
          </div>

          {locked && (
            <button type="button" className="ov-lock-note" onClick={() => go('eligibility')}>
              <LockIcon />
              <span>
                {assessment
                  ? 'Your Eligibility Check result is Not Eligible, so the training modules are locked.'
                  : 'Complete the Eligibility Check to unlock the training modules.'}
              </span>
              <Icon name="arrow" size={14} />
            </button>
          )}

          <dl className="ov-stats">
            <div>
              <dt>Sessions</dt>
              <dd>{summary.testsCompleted}</dd>
            </div>
            <div>
              <dt>Average score</dt>
              <dd>{summary.averageScore == null ? '–' : `${summary.averageScore}%`}</dd>
            </div>
            <div>
              <dt>Eligibility</dt>
              <dd className="ov-stat-text">{eligStatus || 'Not checked'}</dd>
            </div>
          </dl>
        </div>

        <aside className="ov-profile">
          <Avatar user={user} size={52} ring />
          <div className="ov-profile-meta">
            <strong>{user?.name}</strong>
            <span>{user?.isEmailVerified ? 'Verified candidate' : 'Verification pending'}</span>
          </div>
          <span className="ov-profile-date"><Icon name="clock" size={13} />{today}</span>
        </aside>
      </section>

      {/* ---------- Stages (vertical) ---------- */}
      <section className="ov-panel">
        <header className="ov-panel-head">
          <div>
            <h3>Pakistan Army Selection &amp; Training Stages</h3>
            <p>Four-stage pathway from AS&amp;RC Initials to commissioning at PMA Kakul</p>
          </div>
          <button type="button" className="ov-link" onClick={() => go('initials')}>
            Go to Initials <Icon name="arrow" size={14} />
          </button>
        </header>

        <ol className="ov-timeline">
          {OVERVIEW_STAGES.map((stage, i) => (
            <Fragment key={stage.step}>
              <li
                className={`ov-stage${i === 0 ? ' is-current' : ''}${locked ? ' is-locked' : ''}`}
                style={{ animationDelay: `${0.06 * i}s` }}
              >
                <div className="ov-rail" aria-hidden="true">
                  <span className="ov-node">{stage.step}</span>
                </div>

                <button type="button" className="ov-stage-card" onClick={() => go(stage.go)}>
                  <div className="ov-stage-media">
                    <ImageSlot src={stage.image} label={stage.title} />
                    {locked && (
                      <span className="ov-media-lock"><LockIcon size={20} /></span>
                    )}
                  </div>

                  <div className="ov-stage-body">
                    <div className="ov-stage-meta">
                      <span className="ov-stage-step">STAGE {stage.step}</span>
                      {locked
                        ? <span className="ov-locked-pill"><LockIcon size={12} /> Locked</span>
                        : <Pill tone={stage.tone}>{stage.badge}</Pill>}
                    </div>
                    <h4>{stage.title}</h4>
                    <p className="ov-stage-sub">{stage.subtitle}</p>
                    <p className="ov-stage-detail">{stage.detail}</p>
                    <ul className="ov-tags">
                      {stage.tags.map(tag => <li key={tag}>{tag}</li>)}
                    </ul>
                    <span className="ov-stage-cta">
                      {locked ? 'Unlock with Eligibility Check' : stage.cta} <Icon name="arrow" size={14} />
                    </span>
                  </div>
                </button>
              </li>

              {/* Fitness module sits right under Stage 01 (the PFT is part of Initial Selection) */}
              {stage.step === '01' && (
                <li className={`ov-stage ov-stage-fitness${locked ? ' is-locked' : ''}`}>
                  <div className="ov-rail" aria-hidden="true">
                    <span className="ov-node ov-node-sub"><Icon name="flame" size={16} /></span>
                  </div>
                  <button type="button" className="ov-stage-card" onClick={() => go('initials', 'fitness')}>
                    <div className="ov-stage-media">
                      <ImageSlot src={FITNESS_MODULE.image} label="Fitness preparation" />
                      {locked && <span className="ov-media-lock"><LockIcon size={20} /></span>}
                    </div>
                    <div className="ov-stage-body">
                      <div className="ov-stage-meta">
                        <span className="ov-stage-step">STAGE 01 · PHYSICAL TEST</span>
                        {locked
                          ? <span className="ov-locked-pill"><LockIcon size={12} /> Locked</span>
                          : <Pill tone="good">Part of Initials</Pill>}
                      </div>
                      <h4>Fitness Preparation</h4>
                      <p className="ov-stage-sub">Five mandatory events — pass all five</p>
                      <ul className="ov-module-events">
                        {FITNESS_MODULE.events.map(ev => (
                          <li key={ev.name}><span>{ev.name}</span><strong>{ev.standard}</strong></li>
                        ))}
                      </ul>
                      <span className="ov-stage-cta">
                        {locked ? 'Unlock with Eligibility Check' : 'Open in Initials'} <Icon name="arrow" size={14} />
                      </span>
                    </div>
                  </button>
                </li>
              )}
            </Fragment>
          ))}
        </ol>
      </section>

    </div>
  );
}