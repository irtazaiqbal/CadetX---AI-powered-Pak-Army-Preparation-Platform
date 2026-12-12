import { useEffect, useRef, useState } from 'react';
import { SECTIONS } from '../../candidate/data/candidate.data';
import { Icon } from '../../../shared/components/ui';
import FitnessGuide from './FitnessGuide';
import {
  INITIAL_INTERVIEW_TOPICS,
  INITIAL_MEDICAL_CHECKS,
  INITIAL_STAGES,
  MCQ_TIPS,
  MEDICAL_TIPS
} from '../data/initials.data';
import '../styles/initials.css';

const STAGE_IDS = INITIAL_STAGES.map(s => s.id);

function questionLabel(count) {
  if (!count) return 'Questions coming soon';
  return `${count} question${count === 1 ? '' : 's'} available`;
}

const PRACTICE_SECTIONS = {
  verbal: { route: 'verbal-practice', progressKey: 'verbalProgress' },
  academic: { route: 'academic-practice', progressKey: 'academicProgress' }
};

/* ---------- Stage 01: Computerized MCQs ---------- */
function McqDetail({ summary, go }) {
  return (
    <>
      <div className="ini-cats">
        {SECTIONS.map((section, i) => {
          const count = summary.questionCounts?.[section.id] || 0;
          const practice = PRACTICE_SECTIONS[section.id];
          const canStart = Boolean(practice) && count > 0;
          const progress = practice ? (summary[practice.progressKey] || {}) : {};
          const percent = progress.completionPercent || 0;

          return (
            <article key={section.id} className={`ini-cat${canStart ? ' is-live' : ''}`} style={{ '--i': i }}>
              <div className="ini-cat-media">
                <img src={section.image} alt="" loading="lazy" />
                <span className="ini-cat-code">Test {section.code}</span>
              </div>
              <div className="ini-cat-body">
                <h4>{section.label}</h4>
                <p>{section.hint}</p>
                <dl className="ini-cat-meta">
                  <div><dt>Format</dt><dd>{section.spec}</dd></div>
                  <div><dt>Bank</dt><dd>{questionLabel(count)}</dd></div>
                </dl>

                {practice && count > 0 && (
                  <div className="ini-progress" aria-label={`${percent}% of ${section.label} questions practised`}>
                    <div className="ini-progress-top">
                      <span>Your progress</span>
                      <strong>{percent}%</strong>
                    </div>
                    <div className="ini-progress-track">
                      <span style={{ '--w': `${percent}%` }} />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  className={`ini-btn${canStart ? '' : ' is-muted'}`}
                  disabled={!canStart}
                  onClick={() => canStart && go(practice.route)}
                >
                  {canStart ? <>Start practice <Icon name="arrow" size={15} /></> : practice ? 'No questions yet' : 'Practice opens soon'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <section className="ini-note">
        <h4><Icon name="target" size={16} /> How to do well in the MCQ tests</h4>
        <ul>{MCQ_TIPS.map(tip => <li key={tip}>{tip}</li>)}</ul>
      </section>
    </>
  );
}

/* ---------- Stage 03: Medical & Interview ---------- */
function MedicalDetail() {
  return (
    <div className="ini-med">
      <section className="ini-med-col">
        <h4 className="ini-sub"><span>A</span> Initial medical screening</h4>
        <ul className="ini-checks">
          {INITIAL_MEDICAL_CHECKS.map((item, i) => (
            <li key={item.label} style={{ '--i': i }}>
              <span className="ini-check-icon"><Icon name="check" size={14} /></span>
              <div>
                <strong>{item.label}</strong>
                <small>{item.value}</small>
              </div>
            </li>
          ))}
        </ul>
        <div className="ini-note compact">
          <h4><Icon name="shield" size={15} /> Before the medical</h4>
          <ul>{MEDICAL_TIPS.map(tip => <li key={tip}>{tip}</li>)}</ul>
        </div>
      </section>

      <section className="ini-med-col">
        <h4 className="ini-sub"><span>B</span> Preliminary interview</h4>
        <ol className="ini-topics">
          {INITIAL_INTERVIEW_TOPICS.map((topic, i) => (
            <li key={topic.id} style={{ '--i': i }}>
              <span className="ini-topic-num">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <strong>{topic.title}</strong>
                <p>{topic.detail}</p>
                <small><Icon name="check" size={12} /> {topic.tip}</small>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

const STAGE_INTROS = {
  mcq: 'Three computerized tests at AS&RC. Verbal Intelligence and Academic practice are open now; Non-Verbal practice is coming next.',
  fitness: 'Taken after you clear the MCQ tests. Pass all five events to move on. Open an event to see how to perform it, how to pass, common mistakes and an 8-week plan.',
  medical: 'A basic medical check and a short interview with the selection panel, usually on the same visit.'
};

// focus === 'fitness' opens the page with the Physical Fitness stage expanded (used by the Overview card).
export default function InitialsHub({ summary, go, focus }) {
  const [openId, setOpenId] = useState(STAGE_IDS.includes(focus) ? focus : null);
  const panelRef = useRef(null);
  const shouldScroll = useRef(Boolean(STAGE_IDS.includes(focus)));

  useEffect(() => {
    if (STAGE_IDS.includes(focus)) {
      setOpenId(focus);
      shouldScroll.current = true;
    }
  }, [focus]);

  useEffect(() => {
    if (!openId || !shouldScroll.current) return;
    shouldScroll.current = false;
    const id = window.setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(id);
  }, [openId]);

  function toggle(id) {
    setOpenId(prev => {
      const next = prev === id ? null : id;
      shouldScroll.current = Boolean(next);
      return next;
    });
  }

  const openStage = INITIAL_STAGES.find(s => s.id === openId);

  return (
    <div className="ini">
      <header className="ini-hero">
        <div className="ini-hero-inner">
          <span className="ini-kicker">Stage 01 · AS&amp;RC Initial Selection</span>
          <h2>Initials Preparation</h2>
          <p>
            Everything you face at the Army Selection &amp; Recruitment Centre, in the order you face it.
            Choose a stage below to open its full guide.
          </p>
          <ul className="ini-hero-stats">
            <li><strong>3</strong><span>Stages</span></li>
            <li><strong>3</strong><span>MCQ tests</span></li>
            <li><strong>5</strong><span>Fitness events</span></li>
          </ul>
        </div>
      </header>

      <div className="ini-stages" role="list">
        {INITIAL_STAGES.map((stage, i) => {
          const on = openId === stage.id;
          return (
            <div key={stage.id} role="listitem" className="ini-stage-wrap" style={{ '--i': i }}>
              <button
                type="button"
                className={`ini-stage${on ? ' is-open' : ''}`}
                onClick={() => toggle(stage.id)}
                aria-expanded={on}
                aria-controls="ini-panel"
              >
                <div className="ini-stage-media">
                  <img src={stage.image} alt="" loading="lazy" />
                  <span className="ini-stage-step">{stage.step}</span>
                </div>
                <div className="ini-stage-body">
                  <span className="ini-stage-label">Stage {stage.step}</span>
                  <h3>{stage.title}</h3>
                  <p>{stage.short}</p>
                  <ul className="ini-facts">
                    {stage.facts.map(f => <li key={f}>{f}</li>)}
                  </ul>
                  <span className="ini-stage-cta">
                    {on ? 'Hide details' : 'View details'}
                    <span className="ini-stage-chev"><Icon name="chevron" size={14} /></span>
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {openStage ? (
        <section
          key={openStage.id}
          id="ini-panel"
          ref={panelRef}
          className="ini-panel"
          aria-label={`${openStage.title} details`}
        >
          <header className="ini-panel-head">
            <div>
              <span className="ini-kicker">Stage {openStage.step} of 03</span>
              <h3>{openStage.title}</h3>
              <p>{STAGE_INTROS[openStage.id]}</p>
            </div>
            <button type="button" className="ini-close" onClick={() => toggle(openStage.id)} aria-label="Close details">
              <Icon name="close" size={16} />
            </button>
          </header>

          <div className="ini-panel-body">
            {openStage.id === 'mcq' && <McqDetail summary={summary} go={go} />}
            {openStage.id === 'fitness' && <FitnessGuide />}
            {openStage.id === 'medical' && <MedicalDetail />}
          </div>
        </section>
      ) : (
        <p id="ini-panel" className="ini-hint">
          <Icon name="arrow" size={15} /> Select a stage above to see its full details.
        </p>
      )}
    </div>
  );
}
