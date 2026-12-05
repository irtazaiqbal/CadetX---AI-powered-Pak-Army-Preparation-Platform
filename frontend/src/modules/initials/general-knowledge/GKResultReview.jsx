import { useMemo, useState } from 'react';
import { Icon, Pill } from '../../../shared/ui';

function formatDuration(seconds = 0) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export default function GKResultReview({ outcome, onRetry, onNextModule, onAllModules, onBack }) {
  const [filter, setFilter] = useState('all');
  const { summary, results, moduleTitle, comparison, nextModule } = outcome;

  const filtered = useMemo(() => {
    if (filter === 'correct') return results.filter(item => item.isCorrect);
    if (filter === 'wrong') return results.filter(item => item.selectedOption && !item.isCorrect);
    if (filter === 'unanswered') return results.filter(item => !item.selectedOption);
    return results;
  }, [results, filter]);

  const tone = summary.score >= 70 ? 'good' : summary.score >= 50 ? 'warn' : 'off';

  return (
    <div className="gk-result">
      <section className="gk-result-banner">
        <div>
          <span className="gk-result-kicker">Practice Result · {moduleTitle || 'General Knowledge'}</span>
          <h3>
            You scored {summary.score}% ({summary.correctCount} of {summary.totalQuestions} correct)
          </h3>
          <p className="muted">
            {comparison
              ? `Previous attempt on ${moduleTitle}: ${comparison.previousScore}% (${comparison.scoreDelta >= 0 ? `+${comparison.scoreDelta}%` : `${comparison.scoreDelta}%`} change).`
              : `First completed attempt on ${moduleTitle}. Review every verified answer below.`}
          </p>
        </div>
        <div className="gk-result-actions">
          {comparison && (
            <Pill tone={comparison.scoreDelta > 0 ? 'good' : comparison.scoreDelta < 0 ? 'off' : 'neutral'}>
              {comparison.scoreDelta > 0 ? `+${comparison.scoreDelta}% vs previous` : comparison.scoreDelta < 0 ? `${comparison.scoreDelta}% vs previous` : 'Same as previous'}
            </Pill>
          )}
          <Pill tone={tone}>{summary.score >= 70 ? 'Strong readiness' : summary.score >= 50 ? 'Developing' : 'Needs revision'}</Pill>
        </div>
      </section>

      <div className="stats">
        <div className="stat">
          <div className="stat-top">
            <span className="stat-label">Final score</span>
            <span className="stat-icon"><Icon name="target" size={16} /></span>
          </div>
          <div className="stat-value">{summary.score}%</div>
          <div className="stat-note">{summary.correctCount} / {summary.totalQuestions} correct</div>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span className="stat-label">Accuracy</span>
            <span className="stat-icon"><Icon name="check" size={16} /></span>
          </div>
          <div className="stat-value">{summary.accuracy}%</div>
          <div className="stat-note">{summary.answeredCount} answered</div>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span className="stat-label">Incorrect</span>
            <span className="stat-icon"><Icon name="close" size={16} /></span>
          </div>
          <div className="stat-value">{summary.wrongCount}</div>
          <div className="stat-note">{summary.unansweredCount} unanswered</div>
        </div>
        <div className="stat">
          <div className="stat-top">
            <span className="stat-label">Time taken</span>
            <span className="stat-icon"><Icon name="clock" size={16} /></span>
          </div>
          <div className="stat-value">{formatDuration(summary.durationSeconds)}</div>
          <div className="stat-note">Elapsed duration</div>
        </div>
      </div>

      <section className="card">
        <header className="card-head">
          <div>
            <h3>Answer key &amp; full review</h3>
            <p>All {results.length} MCQs with your selection and the verified answer</p>
          </div>
          <div className="gk-filter-tabs" role="tablist" aria-label="Filter reviewed questions">
            <button type="button" className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
              All ({results.length})
            </button>
            <button type="button" className={filter === 'correct' ? 'on' : ''} onClick={() => setFilter('correct')}>
              Correct ({summary.correctCount})
            </button>
            <button type="button" className={filter === 'wrong' ? 'on' : ''} onClick={() => setFilter('wrong')}>
              Incorrect ({summary.wrongCount})
            </button>
            <button type="button" className={filter === 'unanswered' ? 'on' : ''} onClick={() => setFilter('unanswered')}>
              Unanswered ({summary.unansweredCount})
            </button>
          </div>
        </header>

        <div className="gk-review-list">
          {filtered.map((item, idx) => {
            const originalIndex = results.findIndex(r => r.questionId === item.questionId);
            const statusTone = item.isCorrect ? 'good' : item.selectedOption ? 'off' : 'neutral';
            const statusLabel = item.isCorrect ? 'Correct' : item.selectedOption ? 'Incorrect' : 'Unanswered';

            return (
              <article key={item.questionId} className="gk-review-item">
                <header className="gk-review-head">
                  <div className="gk-tags">
                    <strong>Question {originalIndex >= 0 ? originalIndex + 1 : idx + 1}</strong>
                    {item.subcategoryName && <Pill tone="neutral">{item.subcategoryName}</Pill>}
                  </div>
                  <Pill tone={statusTone}>{statusLabel}</Pill>
                </header>

                <p className="gk-review-stem">{item.questionText}</p>

                <div className="qoptions">
                  {item.options.map(option => {
                    const isTrueAnswer = option.key === item.correctAnswer;
                    const isUserPick = option.key === item.selectedOption;
                    let cls = '';
                    if (isTrueAnswer) cls = 'correct';
                    else if (isUserPick) cls = 'wrong';

                    return (
                      <div key={option.key} className={cls}>
                        <b>{option.key}.</b> {option.text}
                        {isTrueAnswer && <em>Correct answer</em>}
                        {isUserPick && !isTrueAnswer && <em className="wrong-tag">Your answer</em>}
                      </div>
                    );
                  })}
                </div>

                {item.explanation && (
                  <div className="gk-explanation">
                    <strong>Explanation:</strong> {item.explanation}
                  </div>
                )}
              </article>
            );
          })}
          {filtered.length === 0 && (
            <p className="muted">No questions match this filter.</p>
          )}
        </div>

        <footer className="actions gk-result-foot">
          {nextModule && (
            <button type="button" className="btn brass has-arrow" onClick={() => onNextModule(nextModule)}>
              Next: Module {nextModule} <Icon name="arrow" size={15} />
            </button>
          )}
          <button type="button" className="btn primary" onClick={onRetry}>
            <Icon name="refresh" size={15} /> Retry {moduleTitle || 'module'}
          </button>
          <button type="button" className="btn ghost" onClick={onAllModules}>
            All modules
          </button>
          <button type="button" className="btn ghost" onClick={onBack}>
            Back to practice
          </button>
        </footer>
      </section>
    </div>
  );
}
