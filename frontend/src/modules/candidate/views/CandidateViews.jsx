import { IMG } from '../../../shared/data/assets';
import { ARMY_TRAINING_STAGES, SECTIONS } from '../data/candidate.data';
import { Avatar, Empty, Icon, Pill, Stat } from '../../../shared/components/ui';

function questionLabel(count) {
  return count === 0 ? 'No questions yet' : `${count} questions`;
}

const ISSB_DAYS = [
  { day: 'Day 01', title: 'Arrival & Orientation', detail: 'Documentation check, biodata forms, chest number allotment, and briefing at ISSB center.' },
  { day: 'Day 02', title: 'Psychologist Battery', detail: 'Word Association Test (WAT), Thematic Apperception Test (TAT), Sentence Completion, and Self-Description.' },
  { day: 'Day 03', title: 'GTO Outdoor Tasks', detail: 'Group Discussion, Group Planning, Progressive Group Task, Half Group Task, and Individual Obstacles.' },
  { day: 'Day 04', title: 'Command Task & Interview', detail: 'Deputy President Interview, Command Task, Final Group Task, and final board conference.' }
];

const PMA_TERMS = [
  { term: '1st Term', focus: 'Basic Military Training', detail: 'Drill discipline, physical conditioning, turnout, field craft, and weapon safety.' },
  { term: '2nd Term', focus: 'Tactical & Weapon Mastery', detail: 'Section/platoon tactics, night navigation, endurance marches, and firing ranges.' },
  { term: '3rd Term', focus: 'Leadership & Academics', detail: 'Military history, leadership exercises, obstacle courses, and command appointments.' },
  { term: '4th Term', focus: 'Commissioning & Parade', detail: 'Exercise Qiyadat, final tactical evaluations, and Passing-Out Parade at PMA Kakul.' }
];

export function CandidateOverview({ user, summary, assessment, go }) {
  const first = user?.name?.split(' ')[0] || 'Candidate';
  const hasTests = summary.testsCompleted > 0;
  const eligStatus = assessment?.computed?.overallStatus;

  return (
    <>
      <section className="banner">
        <img className="banner-media" src={IMG.banner} alt="" />
        <div className="banner-scrim" />
        <div className="banner-copy">
          <span className="banner-kicker"><span className="live-dot" />Pakistan Army Officer Training Portal</span>
          <h2>Welcome back, {first}</h2>
          <p>
            Follow the official selection stages — start with Eligibility Check and Initials (Verbal, Non-Verbal, Academic MCQs, Physical, Medical &amp; Interview).
          </p>
          <div className="head-actions">
            <button className="btn brass has-arrow" onClick={() => go('initials')}>
              Open Initials <Icon name="arrow" size={16} />
            </button>
            <button className="btn ghost" onClick={() => go('eligibility')}>
              {eligStatus ? `Eligibility: ${eligStatus}` : 'Run Eligibility Check'}
            </button>
          </div>
        </div>
        <div className="banner-profile">
          <Avatar user={user} size={46} ring />
          <div className="banner-profile-meta">
            <strong>{user?.name}</strong>
            <span>{user?.isEmailVerified ? 'Verified candidate' : 'Verification pending'}</span>
          </div>
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <div>
            <h3>Pakistan Army Selection &amp; Training Stages</h3>
            <p>Four-stage pathway from AS&amp;RC Initials to commissioning at PMA Kakul</p>
          </div>
          <button className="link" onClick={() => go('initials')}>Go to Initials</button>
        </header>

        <div className="army-pathway">
          {ARMY_TRAINING_STAGES.map(stage => (
            <button
              key={stage.step}
              type="button"
              className={`stage-card${stage.step === '01' ? ' is-active' : ''}`}
              onClick={() => go(stage.id)}
            >
              <div className="stage-top">
                <span className="stage-step">STAGE {stage.step}</span>
                <Pill tone={stage.tone}>{stage.badge}</Pill>
              </div>
              <strong>{stage.title}</strong>
              <p>{stage.summary}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <header className="card-head">
            <div><h3>Initials MCQ Categories</h3><p>Stage 01 computerized test subjects</p></div>
            <button className="link" onClick={() => go('initials')}>View all Initial steps</button>
          </header>
          <div className="section-list">
            {SECTIONS.map(section => (
              <button
                key={section.id}
                className="section-row"
                onClick={() => go(section.id === 'academic' && summary.questionCounts[section.id] > 0 ? 'academic-practice' : 'initials')}
              >
                <span className="section-thumb-wrap">
                  <img className="section-thumb" src={section.image} alt="" />
                </span>
                <span className="section-text"><strong>{section.label}</strong><small>{section.hint}</small></span>
                <Pill tone={summary.questionCounts[section.id] ? 'good' : 'neutral'}>{questionLabel(summary.questionCounts[section.id])}</Pill>
                <span className="section-arrow"><Icon name="chevron" size={16} /></span>
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <header className="card-head">
            <div><h3>Recent sessions</h3><p>Your latest completed practice tests</p></div>
            {hasTests && <button className="link" onClick={() => go('results')}>View results</button>}
          </header>
          {summary.recent.length === 0 ? (
            <Empty icon="chart" title="No sessions yet" text="Start Academic practice in Initials to see your completed sessions here." />
          ) : (
            <ul className="recent">
              {summary.recent.slice(0, 5).map(item => (
                <li key={item.id}>
                  <strong>{item.section}</strong>
                  <span>{item.score}%</span>
                  <time>{new Date(item.takenAt).toLocaleDateString()}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

export function ArmyTrainingRoadmap({ go }) {
  return (
    <div className="stack">
      <section className="initials-hero">
        <div>
          <span className="gk-result-kicker">Post-Initials Selection &amp; Academy Commissioning</span>
          <h2>ISSB, Final Medical &amp; PMA Kakul</h2>
          <p className="muted">
            After clearing Stage 01 (Initials at AS&amp;RC), candidates progress through the 4-day ISSB board, CMH Final Medical, and 2-year PMA Long Course training.
          </p>
        </div>
        <button type="button" className="btn brass has-arrow" onClick={() => go('initials')}>
          Stage 01: Initials <Icon name="arrow" size={15} />
        </button>
      </section>

      <section className="card">
        <header className="card-head">
          <div>
            <h3>Stage 02 · ISSB 4-Day Selection Schedule</h3>
            <p>Inter-Services Selection Board assessment across Psychologist, GTO, and Deputy President dimensions</p>
          </div>
          <Pill tone="warn">Next Phase</Pill>
        </header>
        <div className="issb-days">
          {ISSB_DAYS.map(item => (
            <article key={item.day} className="issb-day-card">
              <span className="stage-step">{item.day}</span>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <header className="card-head">
            <div>
              <h3>Stage 03 · Final Medical Board (CMH)</h3>
              <p>Conducted for ISSB-recommended candidates before final merit selection</p>
            </div>
          </header>
          <dl className="facts">
            <div><dt>Medical Board</dt><dd className="no-cap">Detailed specialist checkup at Combined Military Hospital (CMH)</dd></div>
            <div><dt>Specialists</dt><dd className="no-cap">Ophthalmology, ENT, Surgical, Medical &amp; Orthopedic review</dd></div>
            <div><dt>Merit List</dt><dd className="no-cap">GHQ compiles final merit from ISSB score, academics &amp; medical fitness</dd></div>
            <div><dt>Joining</dt><dd className="no-cap">Issuance of PMA Long Course joining instructions</dd></div>
          </dl>
        </section>

        <section className="card">
          <header className="card-head">
            <div>
              <h3>Stage 04 · PMA Kakul (4 Terms / 2 Years)</h3>
              <p>Gentleman Cadet progression to commission as Second Lieutenant</p>
            </div>
          </header>
          <div className="pma-terms">
            {PMA_TERMS.map(item => (
              <div key={item.term} className="pma-term-row">
                <span className="pma-term-badge">{item.term}</span>
                <div>
                  <strong>{item.focus}</strong>
                  <small>{item.detail}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function CandidateResults({ summary }) {
  const acad = summary.academicProgress || { totalQuestions: 0, practicedUnique: 0, remainingQuestions: 0, completionPercent: 0 };
  const verbal = summary.verbalProgress || { totalQuestions: 0, practicedUnique: 0, remainingQuestions: 0, completionPercent: 0 };

  const coverageBars = [
    { key: 'verbal', title: 'Verbal Intelligence Question Bank Coverage', data: verbal },
    { key: 'academic', title: 'Academic Question Bank Coverage', data: acad }
  ].filter(item => item.data.totalQuestions > 0);

  const totalUnique = acad.practicedUnique + verbal.practicedUnique;
  const totalBank = acad.totalQuestions + verbal.totalQuestions;
  const totalPct = totalBank > 0 ? Math.round((totalUnique / totalBank) * 100) : 0;

  return (
    <div className="stack">
      <div className="stats">
        <Stat label="Sessions completed" value={summary.testsCompleted} note="15-MCQ practice sets" icon="practice" />
        <Stat label="Average score" value={summary.averageScore == null ? '–' : `${summary.averageScore}%`} note="Across all sessions" icon="target" />
        <Stat label="Best score" value={summary.bestScore == null ? '–' : `${summary.bestScore}%`} note="Personal high" icon="flame" />
        <Stat label="MCQs covered" value={`${totalUnique} / ${totalBank}`} note={`${totalPct}% across open banks`} icon="book" />
      </div>

      {coverageBars.map(({ key, title, data }) => (
        <section key={key} className="card">
          <header className="card-head">
            <div>
              <h3>{title}</h3>
              <p>
                {data.practicedUnique} of {data.totalQuestions} published MCQs practiced · {data.remainingQuestions} new MCQs remaining
              </p>
            </div>
            <Pill tone={data.completionPercent === 100 ? 'good' : 'neutral'}>{data.completionPercent}%</Pill>
          </header>
          <div className="gk-bar">
            <div className="gk-bar-fill" style={{ width: `${data.completionPercent}%` }} />
          </div>
        </section>
      ))}

      <section className="card">
        <header className="card-head">
          <div><h3>Session history</h3><p>Every completed 15-MCQ practice session, newest first</p></div>
        </header>
        {summary.recent.length === 0 ? (
          <Empty icon="chart" title="No results yet" text="Complete a practice session and your score, accuracy and progress will show here." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Category</th><th>Correct</th><th>Score</th><th>Accuracy</th></tr></thead>
              <tbody>
                {summary.recent.map(item => (
                  <tr key={item.id}>
                    <td>{new Date(item.takenAt).toLocaleDateString()}</td>
                    <td>{item.section}</td>
                    <td>{item.correctCount ?? '–'} / {item.totalQuestions ?? 15}</td>
                    <td>
                      <Pill tone={item.score >= 70 ? 'good' : item.score >= 50 ? 'warn' : 'off'}>
                        {item.score}%
                      </Pill>
                    </td>
                    <td>{item.accuracy}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function Profile({ user }) {
  return (
    <section className="card profile">
      <div className="profile-head">
        <Avatar user={user} size={64} ring />
        <div>
          <h3>{user?.name}</h3>
          <p className="muted">{user?.email}</p>
        </div>
      </div>
      <dl className="facts">
        <div><dt>Role</dt><dd>{user?.role}</dd></div>
        <div><dt>Email</dt><dd>{user?.isEmailVerified ? 'Verified' : 'Not verified'}</dd></div>
        <div><dt>Account ID</dt><dd className="mono">{user?.id}</dd></div>
      </dl>
    </section>
  );
}
