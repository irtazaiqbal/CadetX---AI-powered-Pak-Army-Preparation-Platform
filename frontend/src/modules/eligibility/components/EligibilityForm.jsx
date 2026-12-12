import { useState } from 'react';
import { Icon, Spinner } from '../../../shared/components/ui';
import {
  DOMICILES,
  EDUCATION_LEVELS,
  GENDERS,
  MARITAL_STATUSES,
  NATIONALITIES
} from '../data/eligibility.constants';

export default function EligibilityForm({ initialData, busy, serverError, onSubmit, onCancel }) {
  const [form, setForm] = useState(initialData);
  const [localError, setLocalError] = useState('');

  const update = (key, value) => {
    setLocalError('');
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const obt = Number(form.obtainedMarks);
  const tot = Number(form.totalMarks);
  const previewPct =
    form.obtainedMarks !== '' && tot > 0 && obt >= 0 && obt <= tot
      ? `${(Math.round((obt / tot) * 1000) / 10)}%`
      : null;

  function handleSubmit(e) {
    e.preventDefault();
    setLocalError('');

    if (!form.dateOfBirth) return setLocalError('Please select your Date of Birth.');
    if (form.obtainedMarks === '' || tot <= 0 || obt < 0 || obt > tot) {
      return setLocalError('Please enter valid Obtained Marks and Total Marks.');
    }
    const h = Number(form.heightCm);
    const w = Number(form.weightKg);
    if (!h || h < 100 || h > 250) return setLocalError('Please enter a valid Height in cm (100–250).');
    if (!w || w < 30 || w > 200) return setLocalError('Please enter a valid Weight in kg (30–200).');

    const rej = Number(form.issbRejectionCount);
    if (Number.isNaN(rej) || rej < 0 || rej > 10) {
      return setLocalError('Please enter a valid ISSB Rejection Count (0–10).');
    }

    onSubmit({
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      maritalStatus: form.maritalStatus,
      nationality: form.nationality,
      domicile: form.domicile,
      educationLevel: form.educationLevel,
      obtainedMarks: obt,
      totalMarks: tot,
      heightCm: h,
      weightKg: w,
      issbRejectionCount: rej,
      previousAcademyWithdrawal: Boolean(form.previousAcademyWithdrawal)
    });
  }

  return (
    <section className="card elig-card">
      <header className="card-head">
        <div>
          <h3>PMA Long Course Eligibility Check</h3>
          <p>Enter your details below to automatically evaluate your eligibility before starting preparation.</p>
        </div>
        {onCancel && (
          <button type="button" className="btn ghost" onClick={onCancel}>
            View saved result
          </button>
        )}
      </header>

      {(localError || serverError) && (
        <div className="alert error" role="alert">{localError || serverError}</div>
      )}

      <form onSubmit={handleSubmit} className="stack">
        <div className="elig-group">
          <span className="elig-group-title">Personal Information</span>
          <div className="field-row">
            <div className="field">
              <label htmlFor="elig-dob">Date of Birth</label>
              <input
                id="elig-dob"
                type="date"
                value={form.dateOfBirth}
                onChange={e => update('dateOfBirth', e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="elig-gender">Gender</label>
              <select id="elig-gender" value={form.gender} onChange={e => update('gender', e.target.value)}>
                {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>

            <div className="field">
              <label htmlFor="elig-marital">Marital Status</label>
              <select id="elig-marital" value={form.maritalStatus} onChange={e => update('maritalStatus', e.target.value)}>
                {MARITAL_STATUSES.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div className="field-two">
            <div className="field">
              <label htmlFor="elig-nationality">Nationality</label>
              <select id="elig-nationality" value={form.nationality} onChange={e => update('nationality', e.target.value)}>
                {NATIONALITIES.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>

            <div className="field">
              <label htmlFor="elig-domicile">Domicile</label>
              <select id="elig-domicile" value={form.domicile} onChange={e => update('domicile', e.target.value)}>
                {DOMICILES.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="elig-group">
          <div className="elig-group-head">
            <span className="elig-group-title">Education</span>
            {previewPct && <span className="elig-pct-preview">Calculated: {previewPct}</span>}
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="elig-edu">Education Level</label>
              <select id="elig-edu" value={form.educationLevel} onChange={e => update('educationLevel', e.target.value)}>
                {EDUCATION_LEVELS.map(level => <option key={level} value={level}>{level}</option>)}
              </select>
            </div>

            <div className="field">
              <label htmlFor="elig-obtained">Obtained Marks</label>
              <input
                id="elig-obtained"
                type="number"
                min="0"
                step="any"
                value={form.obtainedMarks}
                onChange={e => update('obtainedMarks', e.target.value)}
                placeholder="e.g. 825"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="elig-total">Total Marks</label>
              <input
                id="elig-total"
                type="number"
                min="1"
                step="any"
                value={form.totalMarks}
                onChange={e => update('totalMarks', e.target.value)}
                placeholder="e.g. 1100"
                required
              />
            </div>
          </div>
        </div>

        <div className="elig-group">
          <span className="elig-group-title">Physical &amp; Selection History</span>
          <div className="field-two">
            <div className="field">
              <label htmlFor="elig-height">Height (cm)</label>
              <input
                id="elig-height"
                type="number"
                step="0.1"
                min="100"
                max="250"
                value={form.heightCm}
                onChange={e => update('heightCm', e.target.value)}
                placeholder="e.g. 173"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="elig-weight">Weight (kg)</label>
              <input
                id="elig-weight"
                type="number"
                step="0.1"
                min="30"
                max="200"
                value={form.weightKg}
                onChange={e => update('weightKg', e.target.value)}
                placeholder="e.g. 66"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="elig-issb-rej">ISSB Rejection Count</label>
              <input
                id="elig-issb-rej"
                type="number"
                min="0"
                max="10"
                value={form.issbRejectionCount}
                onChange={e => update('issbRejectionCount', e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="elig-withdrawn">Previous Military Academy Withdrawal</label>
              <select
                id="elig-withdrawn"
                value={form.previousAcademyWithdrawal ? 'yes' : 'no'}
                onChange={e => update('previousAcademyWithdrawal', e.target.value === 'yes')}
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </div>
          </div>
        </div>

        <div className="actions">
          <button type="submit" className="btn primary has-arrow" disabled={busy}>
            {busy && <Spinner size={14} />}
            {busy ? 'Checking eligibility…' : 'Check Eligibility'}
            {!busy && <Icon name="arrow" size={15} />}
          </button>
        </div>
      </form>
    </section>
  );
}
