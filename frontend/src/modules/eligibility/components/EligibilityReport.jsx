import { Icon, Pill } from '../../../shared/components/ui';

export default function EligibilityReport({ user, assessment, onRecheck, onContinue, onInitials }) {
  const { computed, heightCm } = assessment;
  const isEligible = computed.overallStatus === 'Eligible';
  const statusTone = isEligible ? 'good' : 'off';

  return (
    <div className="stack elig-report">
      <section className={`card elig-report-hero tone-${statusTone}`}>
        <div className="elig-report-head">
          <div>
            <span className="gk-result-kicker">Eligibility Result</span>
            <h2>{computed.overallStatus}</h2>
            <p className="muted">
              PMA Long Course — {user?.name || 'Candidate'} · {computed.summaryText}
            </p>
          </div>
          <Pill tone={statusTone}>{computed.overallStatus}</Pill>
        </div>

        <div className="elig-metrics">
          <div>
            <span>Calculated Age</span>
            <strong>{computed.ageLabel}</strong>
          </div>
          <div>
            <span>Education Percentage</span>
            <strong>{computed.educationPercentage}%</strong>
          </div>
          <div>
            <span>Height</span>
            <strong>{heightCm} cm</strong>
          </div>
          <div>
            <span>Body Mass Index</span>
            <strong>BMI {computed.bmi}</strong>
          </div>
        </div>
      </section>

      <section className="card">
        <header className="card-head">
          <div>
            <h3>Automatic Eligibility Checks</h3>
            <p>
              Age evaluated against recruitment cutoff date ({String(computed.cutoffDate).slice(0, 10)}).
            </p>
          </div>
        </header>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Requirement</th>
                <th>Result</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {computed.checks.map(check => (
                <tr key={check.key}>
                  <td><strong>{check.label}</strong></td>
                  <td>
                    <Pill tone={check.status === 'Passed' ? 'good' : 'off'}>
                      {check.status}
                    </Pill>
                  </td>
                  <td className="muted">{check.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="actions">
          {isEligible && (
            <button type="button" className="btn brass has-arrow" onClick={onInitials}>
              Proceed to Initials <Icon name="arrow" size={15} />
            </button>
          )}
          <button type="button" className="btn primary" onClick={onContinue}>
            Go to Overview
          </button>
          <button type="button" className="btn ghost" onClick={onRecheck}>
            Edit / Re-check
          </button>
        </footer>
      </section>
    </div>
  );
}
