import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../api/client';
import { Empty, Icon, Spinner } from '../../../shared/ui';
import { gkApi } from './gk.api';
import GKModules from './GKModules';
import GKSession from './GKSession';
import GKResultReview from './GKResultReview';

export default function GKPractice({ onBack, onComplete }) {
  const [phase, setPhase] = useState('loading'); // loading | modules | session | result | empty | error
  const [modulesData, setModulesData] = useState(null);
  const [moduleMeta, setModuleMeta] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [outcome, setOutcome] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadModules = useCallback(async () => {
    setPhase('loading');
    setError('');
    setOutcome(null);
    try {
      const data = await gkApi.getModules();
      setModulesData(data);
      if (!data.modules || data.modules.length === 0) {
        setPhase('empty');
      } else {
        setPhase('modules');
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load General Knowledge modules.'));
      setPhase('error');
    }
  }, []);

  const startModule = useCallback(async (moduleNumber = 1) => {
    setPhase('loading');
    setError('');
    setOutcome(null);
    try {
      const data = await gkApi.startPractice(moduleNumber);
      if (!data.questions || data.questions.length === 0) {
        setQuestions([]);
        setPhase('empty');
      } else {
        setModuleMeta({
          moduleNumber: data.moduleNumber,
          moduleTitle: data.moduleTitle || `Module ${data.moduleNumber}`,
          totalModules: data.totalModules,
          totalAvailable: data.totalAvailable,
          rangeStart: data.rangeStart,
          rangeEnd: data.rangeEnd
        });
        setQuestions(data.questions);
        setPhase('session');
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load this module.'));
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    loadModules();
  }, [loadModules]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    setError('');
    try {
      const data = await gkApi.submitPractice(payload);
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
          <span className="muted">Initial Test Preparation</span>
          <Icon name="chevron" size={14} />
          <strong>General Knowledge Practice</strong>
          {phase === 'session' && moduleMeta && (
            <span className="gk-pool-note">
              ({moduleMeta.moduleTitle} · Q{moduleMeta.rangeStart}–{moduleMeta.rangeEnd} of {moduleMeta.totalAvailable})
            </span>
          )}
        </div>
        <div className="head-actions">
          {(phase === 'session' || phase === 'result') && (
            <button type="button" className="btn ghost" onClick={loadModules}>
              All modules
            </button>
          )}
          <button type="button" className="btn ghost" onClick={onBack}>
            Back to practice
          </button>
        </div>
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}

      {phase === 'loading' && (
        <section className="card gk-state-card" role="status">
          <Spinner size={24} />
          <p className="muted">Loading General Knowledge modules…</p>
        </section>
      )}

      {phase === 'empty' && (
        <section className="card">
          <Empty
            icon="globe"
            title="No General Knowledge questions published yet"
            text="Once an administrator approves and publishes General Knowledge MCQs in the question bank, they will appear here organized in modules of 10."
          >
            <div className="gk-empty-actions">
              <button type="button" className="btn primary" onClick={loadModules}>
                <Icon name="refresh" size={15} /> Check again
              </button>
              <button type="button" className="btn ghost" onClick={onBack}>
                Back to practice
              </button>
            </div>
          </Empty>
        </section>
      )}

      {phase === 'error' && (
        <section className="card">
          <Empty icon="globe" title="Unable to load practice" text="Please make sure the backend server is running and try again.">
            <div className="gk-empty-actions">
              <button type="button" className="btn primary" onClick={loadModules}>
                <Icon name="refresh" size={15} /> Try again
              </button>
            </div>
          </Empty>
        </section>
      )}

      {phase === 'modules' && modulesData && (
        <GKModules data={modulesData} onStartModule={startModule} />
      )}

      {phase === 'session' && moduleMeta && (
        <GKSession moduleMeta={moduleMeta} questions={questions} submitting={submitting} onSubmit={handleSubmit} />
      )}

      {phase === 'result' && outcome && (
        <GKResultReview
          outcome={outcome}
          onRetry={() => startModule(outcome.moduleNumber || 1)}
          onNextModule={nextMod => startModule(nextMod)}
          onAllModules={loadModules}
          onBack={onBack}
        />
      )}
    </div>
  );
}
