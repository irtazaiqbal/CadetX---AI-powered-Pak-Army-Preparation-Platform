import { IMG } from '../../shared/assets';
import { SECTIONS } from './candidate.data';
import { Avatar, Empty, Icon, Pill, Stat } from '../../shared/ui';

function questionLabel(count) {
  return count === 0 ? 'No questions yet' : `${count} questions`;
}

export function CandidateOverview({ user, summary, go }) {
  const first = user?.name?.split(' ')[0] || 'Candidate';
  const hasTests = summary.testsCompleted > 0;
  const gkProg = summary.gkProgress;

  return (
    <>
      <section className="banner">
        <img className="banner-media" src={IMG.banner} alt="" />
        <div className="banner-scrim" />
        <div className="banner-copy">
          <span className="banner-kicker"><span className="live-dot" />Initial Test Preparation</span>
          <h2>Welcome back, {first}</h2>
          <p>{hasTests ? 'Pick up your next module and compare scores across chapters.' : 'Start Module 1 to build your General Knowledge score and track progress.'}</p>
          <button className="btn brass has-arrow" onClick={() => go(summary.questionCounts.gk > 0 ? 'gk-practice' : 'practice')}>
            Start practice <Icon name="arrow" size={16} />
          </button>
        </div>
        <div className="banner-profile">
          <Avatar user={user} size={46} ring />
          <div className="banner-profile-meta">
            <strong>{user?.name}</strong>
            <span>{user?.isEmailVerified ? 'Verified candidate' : 'Verification pending'}</span>
          </div>
        </div>
      </section>

      <div className="stats">
        <Stat label="Tests completed" value={summary.testsCompleted} note={hasTests ? `${gkProg?.completedModules ?? 0} of ${gkProg?.totalModules ?? 0} modules` : 'None yet'} icon="practice" />
        <Stat label="Average score" value={summary.averageScore == null ? '–' : `${summary.averageScore}%`} note={summary.bestScore == null ? 'Across all tests' : `Best: ${summary.bestScore}%`} icon="target" />
        <Stat label="Accuracy" value={summary.accuracy == null ? '–' : `${summary.accuracy}%`} note="Correct answers" icon="check" />
        <Stat label="Practice streak" value={`${summary.streakDays} ${summary.streakDays === 1 ? 'day' : 'days'}`} note="Consecutive days" icon="flame" />
      </div>

      {gkProg && gkProg.totalModules > 0 && (
        <section className="card">
          <header className="card-head">
            <div>
              <h3>Modular preparation progress</h3>
              <p>
                {gkProg.completedModules} of {gkProg.totalModules} General Knowledge modules completed ·{' '}
                {gkProg.masteredQuestions} of {gkProg.totalQuestions} questions mastered
              </p>
            </div>
            <button className="link" onClick={() => go('gk-practice')}>Open modules</button>
          </header>

          <div className="gk-book-bar-row">
            <div className="gk-bar">
              <div className="gk-bar-fill" style={{ width: `${gkProg.progressPercent}%` }} />
            </div>
            <span className="gk-book-pct">{gkProg.progressPercent}%</span>
          </div>

          <div className="gk-compare-list gk-overview-compare">
            {gkProg.modules.slice(0, 6).map(mod => (
              <div key={mod.moduleNumber} className="gk-compare-row">
                <div className="gk-compare-label">
                  <strong>{mod.title}</strong>
                  <small>Q{mod.rangeStart}–{mod.rangeEnd}</small>
                </div>
                <div className="gk-compare-track">
                  {mod.bestScore != null && <div className="gk-compare-best" style={{ width: `${mod.bestScore}%` }} />}
                  {mod.latestScore != null && <div className="gk-compare-latest" style={{ width: `${mod.latestScore}%` }} />}
                </div>
                <div className="gk-compare-nums">
                  {mod.latestScore != null ? (
                    <>
                      <span>Latest <b>{mod.latestScore}%</b></span>
                      <span className="muted">Best {mod.bestScore}%</span>
                    </>
                  ) : (
                    <span className="muted">Pending</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="two-col">
        <section className="card">
          <header className="card-head">
            <div><h3>Practice sections</h3><p>Initial Test question categories</p></div>
          </header>
          <div className="section-list">
            {SECTIONS.map(section => (
              <button
                key={section.id}
                className="section-row"
                onClick={() => go(section.id === 'gk' && summary.questionCounts[section.id] > 0 ? 'gk-practice' : 'practice')}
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
            <div><h3>Recent tests</h3><p>Your last five attempts</p></div>
            {hasTests && <button className="link" onClick={() => go('results')}>View all</button>}
          </header>
          {summary.recent.length === 0 ? (
            <Empty icon="chart" title="No tests taken yet" text="Finished tests and their scores will be listed here." />
          ) : (
            <ul className="recent">
              {summary.recent.slice(0, 5).map(item => (
                <li key={item.id}>
                  <span>
                    <strong>{item.section}</strong>
                    {item.moduleTitle && <small className="cell-sub">{item.moduleTitle}</small>}
                  </span>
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

export function CandidatePractice({ summary, go }) {
  return (
    <section className="card">
      <header className="card-head">
        <div><h3>Practice</h3><p>Choose a section to practise. Questions are added once your administrator publishes them.</p></div>
      </header>
      <div className="tile-grid">
        {SECTIONS.map(section => {
          const count = summary.questionCounts[section.id];
          const canStart = section.id === 'gk' && count > 0;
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
                </div>
                <div className="tile-foot">
                  <Pill tone={count ? 'good' : 'neutral'}>{questionLabel(count)}</Pill>
                  <button className="btn small" disabled={!canStart} onClick={() => canStart && go?.('gk-practice')}>
                    Start
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function CandidateResults({ summary }) {
  const gkProg = summary.gkProgress;
  return (
    <div className="stack">
      <div className="stats">
        <Stat label="Tests completed" value={summary.testsCompleted} note="Total submissions" icon="practice" />
        <Stat label="Average score" value={summary.averageScore == null ? '–' : `${summary.averageScore}%`} note="Mean across attempts" icon="target" />
        <Stat label="Best score" value={summary.bestScore == null ? '–' : `${summary.bestScore}%`} note="Personal high" icon="flame" />
        <Stat label="Modules completed" value={gkProg ? `${gkProg.completedModules} / ${gkProg.totalModules}` : '0 / 0'} note={`${gkProg?.masteredQuestions ?? 0} questions mastered`} icon="book" />
      </div>

      <section className="card">
        <header className="card-head">
          <div><h3>Results</h3><p>Every finished module attempt, newest first — compare scores across modules</p></div>
        </header>
        {summary.recent.length === 0 ? (
          <Empty icon="chart" title="No results yet" text="Complete a practice test and your score, accuracy and module progress will show here." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Section</th><th>Module</th><th>Correct</th><th>Score</th><th>Accuracy</th></tr></thead>
              <tbody>
                {summary.recent.map(item => (
                  <tr key={item.id}>
                    <td>{new Date(item.takenAt).toLocaleDateString()}</td>
                    <td>{item.section}</td>
                    <td><Pill tone="neutral">{item.moduleTitle || `Module ${item.moduleNumber || 1}`}</Pill></td>
                    <td>{item.correctCount ?? '–'} / {item.totalQuestions ?? 10}</td>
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
