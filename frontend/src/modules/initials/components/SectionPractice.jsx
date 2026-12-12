import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../shared/services/client';
import { Empty, Icon, Spinner } from '../../../shared/components/ui';
import PracticeSession from './PracticeSession';
import PracticeResultReview from './PracticeResultReview';

export default function SectionPractice({ config, api, onBack, onComplete }) {
  const [phase, setPhase] = useState('loading'); // loading | session | result | empty | error
  const [questions, setQuestions] = useState([]);
  const [meta, setMeta] = useState({ totalAvailable: 0, practicedUnique: 0 });
  const [outcome, setOutcome] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadNextBatch = useCallback(async () => {
    setPhase('loading');
    setError('');
    setOutcome(null);
    try {
      const data = await api.startPractice();
      setMeta({
        totalAvailable: data.totalAvailable || 0,
        practicedUnique: data.practicedUnique || 0
      });
      if (!data.questions || data.questions.length === 0) {
        setQuestions([]);
        setPhase('empty');
      } else {
        setQuestions(data.questions);
        setPhase('session');
      }
    } catch (err) {
      setError(getErrorMessage(err, `Could not load ${config.label} practice questions.`));
      setPhase('error');
    }
  }, [api, config.label]);

  useEffect(() => {
    loadNextBatch();
  }, [loadNextBatch]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    setError('');
    try {
      const data = await api.submitPractice(payload);
      setOutcome(data);
      setPhase('result');
      onComplete?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not submit your answers. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="gk-wrap">
      <div className="page-actions">
        <div className="gk-breadcrumb">
          <span className="muted">Initials</span>
          <Icon name="chevron" size={14} />
          <strong>{config.breadcrumb}</strong>
        </div>
        <button type="button" className="btn ghost" onClick={onBack}>
          Back to Initials
        </button>
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}

      {phase === 'loading' && (
        <section className="card gk-state-card" role="status">
          <Spinner size={24} />
          <p className="muted">Preparing your next 15 {config.label} MCQs…</p>
        </section>
      )}

      {phase === 'empty' && (
        <section className="card">
          <Empty
            icon={config.icon}
            title={config.emptyTitle}
            text={config.emptyText}
          >
            <div className="gk-empty-actions">
              <button type="button" className="btn primary" onClick={loadNextBatch}>
                <Icon name="refresh" size={15} /> Check again
              </button>
              <button type="button" className="btn ghost" onClick={onBack}>
                Back to Initials
              </button>
            </div>
          </Empty>
        </section>
      )}

      {phase === 'error' && (
        <section className="card">
          <Empty icon={config.icon} title="Unable to load practice" text="Please make sure the backend server is running and try again.">
            <div className="gk-empty-actions">
              <button type="button" className="btn primary" onClick={loadNextBatch}>
                <Icon name="refresh" size={15} /> Try again
              </button>
            </div>
          </Empty>
        </section>
      )}

      {phase === 'session' && (
        <PracticeSession
          title={config.sessionTitle}
          defaultCategoryLabel={config.label}
          questions={questions}
          meta={meta}
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      )}

      {phase === 'result' && outcome && (
        <PracticeResultReview
          sectionLabel={config.label}
          subtitle={config.resultSubtitle}
          outcome={outcome}
          onNextBatch={loadNextBatch}
          onBack={onBack}
        />
      )}
    </div>
  );
}
