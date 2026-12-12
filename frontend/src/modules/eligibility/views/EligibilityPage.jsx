import { useState } from 'react';
import { getErrorMessage } from '../../../shared/services/client';
import { eligibilityApi } from '../services/eligibility.api';
import { buildInitialForm } from '../data/eligibility.constants';
import EligibilityForm from '../components/EligibilityForm';
import EligibilityReport from '../components/EligibilityReport';

export default function EligibilityPage({ user, assessment, onUpdated, go }) {
  const [editing, setEditing] = useState(!assessment);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleEvaluate(payload) {
    setBusy(true);
    setError('');
    try {
      const saved = await eligibilityApi.evaluate(payload);
      onUpdated(saved);
      setEditing(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not evaluate eligibility. Please verify your inputs.'));
    } finally {
      setBusy(false);
    }
  }

  if (!editing && assessment) {
    return (
      <EligibilityReport
        user={user}
        assessment={assessment}
        onRecheck={() => setEditing(true)}
        onContinue={() => go('overview')}
        onInitials={() => go('initials')}
      />
    );
  }

  return (
    <EligibilityForm
      initialData={buildInitialForm(assessment)}
      busy={busy}
      serverError={error}
      onSubmit={handleEvaluate}
      onCancel={assessment ? () => setEditing(false) : null}
    />
  );
}
