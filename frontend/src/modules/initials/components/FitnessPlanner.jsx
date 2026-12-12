import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../../shared/services/client';
import { Icon, Spinner } from '../../../shared/components/ui';
import { fitnessApi } from '../services/fitness.api';
import { GENERATING_STEPS, emptyPlanForm, formFromInputs, toPayload } from '../data/fitnessPlan.data';
import FitnessPlanForm from './FitnessPlanForm';
import FitnessPlanResult from './FitnessPlanResult';
import '../styles/fitness-plan.css';

// "AI personalised training plan" section at the top of the Fitness guide.
// view: loading → intro (no plan yet) | form | generating | result
export default function FitnessPlanner() {
  const [view, setView] = useState('loading');
  const [info, setInfo] = useState(null);      // { latest, defaults, configured, remainingToday, dailyLimit }
  const [form, setForm] = useState(emptyPlanForm(null));
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);

  useEffect(() => {
    let active = true;
    fitnessApi.getPlan()
      .then(data => {
        if (!active) return;
        setInfo(data);
        setForm(emptyPlanForm(data.defaults));
        setView(data.latest ? 'result' : 'intro');
      })
      .catch(err => { if (active) { setError(getErrorMessage(err)); setView('intro'); } });
    return () => { active = false; };
  }, []);

  // Rotate the progress messages while the AI is working.
  useEffect(() => {
    if (view !== 'generating') return undefined;
    setStep(0);
    const id = setInterval(() => setStep(s => Math.min(s + 1, GENERATING_STEPS.length - 1)), 6000);
    return () => clearInterval(id);
  }, [view]);

  async function generate() {
    setError('');
    setView('generating');
    try {
      const data = await fitnessApi.createPlan(toPayload(form));
      setInfo(prev => ({ ...prev, latest: data.plan, remainingToday: data.remainingToday }));
      setView('result');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create the plan. Please try again.'));
      setView('form');
    }
  }

  function startNewPlan() {
    setError('');
    setForm(info?.latest ? formFromInputs(info.latest.inputs) : emptyPlanForm(info?.defaults));
    setView('form');
  }

  const notConfigured = info && !info.configured;

  return (
    <section className="fp">
      <div className="fp-banner">
        <div className="fp-banner-text">
          <span className="fp-eyebrow light"><Icon name="flame" size={13} /> AI · Personalised</span>
          <h3>Your own PMA fitness plan</h3>
          <p>Enter your current results and schedule. CadetX checks them against the PMA standards and an AI coach builds a week-by-week plan around your weakest events.</p>
        </div>
        {view === 'intro' && (
          <button type="button" className="btn brass" onClick={startNewPlan} disabled={notConfigured || !info}>
            Create my plan <Icon name="arrow" size={15} />
          </button>
        )}
      </div>

      {notConfigured && view !== 'result' && (
        <div className="notice error" role="alert"><span>The AI plan generator is not set up on the server yet (missing OpenRouter API key).</span></div>
      )}
      {error && <div className="notice error" role="alert"><span>{error}</span></div>}

      {view === 'loading' && <div className="fp-loading"><Spinner size={18} /> Loading your plan…</div>}

      {view === 'form' && (
        <FitnessPlanForm
          form={form}
          setForm={setForm}
          onSubmit={generate}
          onCancel={info?.latest ? () => { setError(''); setView('result'); } : () => setView('intro')}
          busy={false}
          remainingToday={info?.remainingToday ?? 0}
          dailyLimit={info?.dailyLimit ?? 0}
          prefilled={Boolean(info?.defaults)}
        />
      )}

      {view === 'generating' && (
        <div className="fp-generating" role="status" aria-live="polite">
          <Spinner size={22} />
          <strong>{GENERATING_STEPS[step]}</strong>
          <span>This usually takes 20–60 seconds on the free AI service. Please keep this page open.</span>
        </div>
      )}

      {view === 'result' && info?.latest && <FitnessPlanResult saved={info.latest} onNewPlan={startNewPlan} />}
    </section>
  );
}
