import {
  INITIAL_INTERVIEW_TOPICS,
  INITIAL_MEDICAL_CHECKS,
  INITIAL_PFT_TESTS,
  SECTIONS
} from '../candidate/candidate.data';
import { Icon, Pill } from '../../shared/ui';

function questionLabel(count) {
  return count === 0 ? 'No questions yet' : `${count} questions`;
}

export default function InitialsHub({ summary, go }) {
  return (
    <div className="initials-wrap">
      <section className="initials-hero">
        <div>
          <span className="gk-result-kicker">Stage 01 · AS&amp;RC Initial Selection</span>
          <h2>Initials Preparation</h2>
          <p className="muted">
            Prepare for all parts of the AS&amp;RC Initial stage: computerized MCQs (Verbal, Non-Verbal &amp; Academic including General Knowledge), Physical Fitness Test, Medical &amp; Preliminary Interview.
          </p>
        </div>
      </section>

      <div className="initials-steps-bar">
        <div className="initials-step-pill">
          <span className="initials-step-num">01</span>
          <div>
            <strong>Computerized MCQs</strong>
            <small>Verbal, Non-Verbal &amp; Academic</small>
          </div>
        </div>
        <div className="initials-step-pill">
          <span className="initials-step-num">02</span>
          <div>
            <strong>Physical Fitness (PFT)</strong>
            <small>5 AS&amp;RC fitness benchmarks</small>
          </div>
        </div>
        <div className="initials-step-pill">
          <span className="initials-step-num">03</span>
          <div>
            <strong>Medical &amp; Interview</strong>
            <small>Screening &amp; panel interview</small>
          </div>
        </div>
      </div>

      <section className="card">
        <header className="card-head">
          <div>
            <h3>Part 1 · Initial MCQ Categories</h3>
            <p>Academic includes General Knowledge, Mathematics, English &amp; Sciences — 15 MCQs per practice session.</p>
          </div>
        </header>

        <div className="tile-grid three-cols">
          {SECTIONS.map(section => {
            const count = summary.questionCounts?.[section.id] || 0;
            const isAcademic = section.id === 'academic';
            const canStart = isAcademic && count > 0;

            return (
              <article key={section.id} className="tile">
                <div className="tile-media">
                  <img src={section.image} alt="" />
                  <div className="tile-media-overlay">
                    <span className="tile-badge"><Icon name={section.icon} size={16} /></span>
                    <span className="tile-code">SEC-{section.code}</span>
                  </div>
                </div>
                <div className="tile-content">
                  <div className="tile-body">
                    <strong>{section.label}</strong>
                    <small>{section.hint}</small>
                    <span className="initials-spec-tag">{section.spec}</span>
                  </div>
                  <div className="tile-foot">
                    <Pill tone={count ? 'good' : 'neutral'}>{questionLabel(count)}</Pill>
                    <button
                      type="button"
                      className="btn small"
                      disabled={!canStart}
                      onClick={() => canStart && go('academic-practice')}
                    >
                      {isAcademic ? 'Start practice' : 'Next phase'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <div>
            <h3>Part 2 · Physical Fitness Test (PFT) Standards</h3>
            <p>Required AS&amp;RC physical benchmarks after clearing the computerized test</p>
          </div>
          <Pill tone="neutral">5 Standards</Pill>
        </header>

        <div className="pft-grid">
          {INITIAL_PFT_TESTS.map(test => (
            <div key={test.id} className="pft-card">
              <div className="pft-top">
                <strong>{test.title}</strong>
                <Pill tone="good">{test.standard}</Pill>
              </div>
              <small>{test.detail}</small>
            </div>
          ))}
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <header className="card-head">
            <div>
              <h3>Part 3A · Initial Medical Screening</h3>
              <p>Preliminary medical requirements checked at AS&amp;RC</p>
            </div>
          </header>
          <dl className="facts">
            {INITIAL_MEDICAL_CHECKS.map(item => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd className="no-cap">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="card">
          <header className="card-head">
            <div>
              <h3>Part 3B · Preliminary Interview</h3>
              <p>Core areas assessed by the AS&amp;RC selection panel</p>
            </div>
          </header>
          <div className="pma-terms">
            {INITIAL_INTERVIEW_TOPICS.map(topic => (
              <div key={topic.id} className="pma-term-row">
                <div>
                  <strong>{topic.title}</strong>
                  <small>{topic.detail}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
