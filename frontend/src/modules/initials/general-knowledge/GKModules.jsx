import { Icon, Pill } from '../../../shared/ui';

function DeltaBadge({ delta }) {
  if (delta === null || delta === undefined) return null;
  if (delta === 0) return <Pill tone="neutral">No change</Pill>;
  return <Pill tone={delta > 0 ? 'good' : 'off'}>{delta > 0 ? `+${delta}%` : `${delta}%`} vs prev</Pill>;
}

export default function GKModules({ data, onStartModule }) {
  const { progress, modules } = data;
  const completedMods = modules.filter(m => m.status === 'completed');

  return (
    <div className="gk-modules-wrap">
      <section className="gk-book-hero">
        <div className="gk-book-copy">
          <span className="gk-result-kicker">Book-Style Sequential Preparation · 10 MCQs per Module</span>
          <h3>General Knowledge Modules</h3>
          <p className="muted">
            Practise sequentially chapter by chapter — Module 1 covers questions 1–10, Module 2 covers 11–20, and so on.
          </p>
          <div className="gk-book-bar-row">
            <div className="gk-bar">
              <div className="gk-bar-fill" style={{ width: `${progress.progressPercent}%` }} />
            </div>
            <span className="gk-book-pct">
              {progress.completedModules} / {progress.totalModules} modules ({progress.progressPercent}%)
            </span>
          </div>
        </div>
        {progress.nextModule && (
          <button type="button" className="btn brass has-arrow" onClick={() => onStartModule(progress.nextModule)}>
            {progress.completedModules > 0 ? `Continue Module ${progress.nextModule}` : 'Start Module 1'}
            <Icon name="arrow" size={16} />
          </button>
        )}
      </section>

      <div className="stats">
        <div className="stat">
          <div className="stat-top">
            <span className="stat-label">Modules completed</span>
            <span className="stat-icon"><Icon name="book" size={16} /></span>
          </div>
          <div className="stat-value">{progress.completedModules} / {progress.totalModules}</div>
          <div className="stat-note">{progress.masteredQuestions} / {progress.totalQuestions} questions mastered</div>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span className="stat-label">Average vs best</span>
            <span className="stat-icon"><Icon name="target" size={16} /></span>
          </div>
          <div className="stat-value">{progress.averageScore == null ? '–' : `${progress.averageScore}%`}</div>
          <div className="stat-note">{progress.bestScore == null ? 'No attempts yet' : `Best score: ${progress.bestScore}%`}</div>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span className="stat-label">Latest attempt</span>
            <span className="stat-icon"><Icon name="chart" size={16} /></span>
          </div>
          <div className="stat-value">{progress.latestScore == null ? '–' : `${progress.latestScore}%`}</div>
          <div className="stat-note">
            {progress.latestDelta == null
              ? `${progress.testsCompleted} total ${progress.testsCompleted === 1 ? 'attempt' : 'attempts'}`
              : `${progress.latestDelta >= 0 ? `+${progress.latestDelta}%` : `${progress.latestDelta}%`} vs prior attempt`}
          </div>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span className="stat-label">Overall accuracy</span>
            <span className="stat-icon"><Icon name="check" size={16} /></span>
          </div>
          <div className="stat-value">{progress.accuracy == null ? '–' : `${progress.accuracy}%`}</div>
          <div className="stat-note">On answered MCQs</div>
        </div>
      </div>

      {completedMods.length > 0 && (
        <section className="card">
          <header className="card-head">
            <div>
              <h3>Module progress comparison</h3>
              <p>Compare your latest score and best score across modules</p>
            </div>
          </header>
          <div className="gk-compare-list">
            {modules.map(mod => (
              <div key={mod.moduleNumber} className="gk-compare-row">
                <div className="gk-compare-label">
                  <strong>{mod.title}</strong>
                  <small>Q{mod.rangeStart}–{mod.rangeEnd}</small>
                </div>
                <div className="gk-compare-track">
                  {mod.bestScore != null && (
                    <div className="gk-compare-best" style={{ width: `${mod.bestScore}%` }} title={`Best: ${mod.bestScore}%`} />
                  )}
                  {mod.latestScore != null && (
                    <div className="gk-compare-latest" style={{ width: `${mod.latestScore}%` }} title={`Latest: ${mod.latestScore}%`} />
                  )}
                </div>
                <div className="gk-compare-nums">
                  {mod.latestScore != null ? (
                    <>
                      <span>Latest <b>{mod.latestScore}%</b></span>
                      <span className="muted">Best {mod.bestScore}%</span>
                    </>
                  ) : (
                    <span className="muted">Not started</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <header className="card-head">
          <div>
            <h3>Select a module</h3>
            <p>Each module holds up to 10 sequential General Knowledge questions</p>
          </div>
        </header>

        <div className="gk-module-grid">
          {modules.map(mod => {
            const done = mod.status === 'completed';
            return (
              <article key={mod.moduleNumber} className={`gk-module-card${done ? ' is-done' : ''}`}>
                <div className="gk-module-top">
                  <div>
                    <span className="gk-module-num">Chapter {String(mod.moduleNumber).padStart(2, '0')}</span>
                    <h4>{mod.title}</h4>
                  </div>
                  <Pill tone={done ? 'good' : 'neutral'}>{done ? 'Completed' : 'Not started'}</Pill>
                </div>

                <p className="gk-module-range">
                  Questions {mod.rangeStart}–{mod.rangeEnd} ({mod.questionCount} {mod.questionCount === 1 ? 'MCQ' : 'MCQs'})
                </p>

                {done ? (
                  <div className="gk-module-metrics">
                    <div>
                      <span>Latest</span>
                      <strong>{mod.latestScore}%</strong>
                    </div>
                    <div>
                      <span>Best</span>
                      <strong>{mod.bestScore}%</strong>
                    </div>
                    <div>
                      <span>Attempts</span>
                      <strong>{mod.attemptsCount}</strong>
                    </div>
                  </div>
                ) : (
                  <p className="gk-module-empty-note">Complete this module to record your score and compare progress.</p>
                )}

                <div className="gk-module-foot">
                  <DeltaBadge delta={mod.scoreDelta} />
                  <button
                    type="button"
                    className={`btn small${done ? ' ghost' : ''}`}
                    onClick={() => onStartModule(mod.moduleNumber)}
                  >
                    {done ? 'Practice again' : `Start ${mod.title}`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
