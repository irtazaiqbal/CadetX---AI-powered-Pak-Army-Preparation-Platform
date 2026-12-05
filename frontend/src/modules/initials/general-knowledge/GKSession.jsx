import { useEffect, useState } from 'react';
import { Icon, Pill, Spinner } from '../../../shared/ui';

function formatClock(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function GKSession({ moduleMeta, questions, submitting, onSubmit }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const current = questions[index];
  const total = questions.length;
  const answeredCount = questions.filter(q => Boolean(answers[q._id])).length;
  const selected = answers[current._id] || null;
  const progressPct = Math.round(((index + 1) / total) * 100);

  function chooseOption(key) {
    setAnswers(prev => ({ ...prev, [current._id]: key }));
  }

  function clearChoice() {
    setAnswers(prev => {
      const next = { ...prev };
      delete next[current._id];
      return next;
    });
  }

  function handleFinish() {
    const unanswered = total - answeredCount;
    if (
      unanswered > 0 &&
      !window.confirm(`You still have ${unanswered} unanswered ${unanswered === 1 ? 'question' : 'questions'}. Submit anyway?`)
    ) {
      return;
    }

    onSubmit({
      moduleNumber: moduleMeta?.moduleNumber || 1,
      answers: questions.map(q => ({
        questionId: q._id,
        selectedOption: answers[q._id] || null
      })),
      durationSeconds: elapsed
    });
  }

  return (
    <div className="gk-session">
      <div className="gk-progress-card">
        <div className="gk-progress-top">
          <div className="gk-progress-meta">
            <strong>
              {moduleMeta?.moduleTitle || `Module ${moduleMeta?.moduleNumber || 1}`} · Question {index + 1} of {total}
            </strong>
            <span className="muted">
              Book Q{moduleMeta?.rangeStart}–{moduleMeta?.rangeEnd} · {answeredCount}/{total} answered
            </span>
          </div>
          <div className="gk-timer" aria-label="Elapsed time">
            <Icon name="clock" size={15} />
            <span className="mono">{formatClock(elapsed)}</span>
          </div>
        </div>

        <div className="gk-bar" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
          <div className="gk-bar-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="gk-nav-dots" aria-label="Question navigator">
          {questions.map((q, idx) => {
            const isCurrent = idx === index;
            const isAnswered = Boolean(answers[q._id]);
            return (
              <button
                key={q._id}
                type="button"
                className={`gk-dot${isCurrent ? ' on' : ''}${isAnswered ? ' done' : ''}`}
                onClick={() => setIndex(idx)}
                aria-label={`Go to question ${idx + 1}${isAnswered ? ' (answered)' : ''}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      <article key={current._id} className="gk-question-card">
        <header className="gk-question-head">
          <div className="gk-tags">
            <Pill tone="neutral">{current.subcategory?.name || current.category?.name || 'General Knowledge'}</Pill>
            {current.difficulty && current.difficulty !== 'unclassified' && (
              <Pill tone="warn">{current.difficulty}</Pill>
            )}
          </div>
          <span className="gk-qnum">MCQ #{(moduleMeta?.rangeStart || 1) + index}</span>
        </header>

        <h4 className="gk-stem">{current.questionText}</h4>

        <div className="gk-options" role="radiogroup" aria-label={`Options for question ${index + 1}`}>
          {current.options.map(option => {
            const isSelected = selected === option.key;
            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`gk-option${isSelected ? ' selected' : ''}`}
                onClick={() => chooseOption(option.key)}
              >
                <span className="gk-option-key">{option.key}</span>
                <span className="gk-option-text">{option.text}</span>
              </button>
            );
          })}
        </div>

        <footer className="gk-footer">
          <div className="gk-footer-left">
            <button type="button" className="btn ghost" disabled={index === 0 || submitting} onClick={() => setIndex(i => i - 1)}>
              Previous
            </button>
            {selected && (
              <button type="button" className="btn ghost" disabled={submitting} onClick={clearChoice}>
                Clear choice
              </button>
            )}
          </div>

          <div className="gk-footer-right">
            {index < total - 1 ? (
              <>
                <button type="button" className="btn ghost" disabled={submitting} onClick={handleFinish}>
                  Finish early
                </button>
                <button type="button" className="btn primary has-arrow" disabled={submitting} onClick={() => setIndex(i => i + 1)}>
                  Next <Icon name="arrow" size={15} />
                </button>
              </>
            ) : (
              <button type="button" className="btn brass" disabled={submitting} onClick={handleFinish}>
                {submitting && <Spinner size={14} />}
                {submitting ? 'Submitting…' : 'Submit & view result'}
              </button>
            )}
          </div>
        </footer>
      </article>
    </div>
  );
}
