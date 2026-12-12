import {
  ACTIVITY_OPTIONS, DAY_OPTIONS, DITCH_OPTIONS, EQUIPMENT_OPTIONS, SESSION_OPTIONS, WEEK_OPTIONS
} from '../data/fitnessPlan.data';

// Pill-style single or multi choice.
function Chips({ name, options, value, onChange, multi = false }) {
  const isOn = v => (multi ? value.includes(v) : value === v);
  const toggle = v => {
    if (!multi) return onChange(v);
    onChange(value.includes(v) ? value.filter(x => x !== v) : [...value, v]);
  };
  return (
    <div className="fp-chips" role={multi ? 'group' : 'radiogroup'} aria-label={name}>
      {options.map(o => (
        <button key={o.value} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={isOn(o.value)}
          className={isOn(o.value) ? 'is-on' : ''} onClick={() => toggle(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Field({ label, hint, children, wide = false }) {
  return (
    <label className={`fp-field${wide ? ' is-wide' : ''}`}>
      <span className="fp-label">{label}</span>
      {children}
      {hint && <span className="fp-hint">{hint}</span>}
    </label>
  );
}

function Group({ step, title, text, children }) {
  return (
    <fieldset className="fp-group">
      <legend><span>{step}</span>{title}</legend>
      {text && <p className="fp-group-text">{text}</p>}
      <div className="fp-grid">{children}</div>
    </fieldset>
  );
}

export default function FitnessPlanForm({ form, setForm, onSubmit, onCancel, busy, remainingToday, dailyLimit, prefilled }) {
  const set = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));
  const setValue = key => value => setForm(prev => ({ ...prev, [key]: value }));
  const choiceMissing = !form.ditch || !form.activityLevel || form.medicalFlag === null;

  return (
    <form className="fp-form" onSubmit={e => { e.preventDefault(); onSubmit(); }}>
      <Group step="1" title="About you" text={prefilled ? 'Filled in from your Eligibility Check. Change anything that is out of date.' : null}>
        <Field label="Age"><input type="number" min="15" max="40" value={form.age} onChange={set('age')} required /></Field>
        <Field label="Gender">
          <select value={form.gender} onChange={set('gender')}>
            <option>Male</option><option>Female</option>
          </select>
        </Field>
        <Field label="Height (cm)"><input type="number" min="120" max="230" step="0.1" value={form.heightCm} onChange={set('heightCm')} required /></Field>
        <Field label="Weight (kg)"><input type="number" min="35" max="160" step="0.1" value={form.weightKg} onChange={set('weightKg')} required /></Field>
      </Group>

      <Group step="2" title="Your current results" text="Test yourself honestly (or use your best recent attempt). The plan is built around your weakest events.">
        <Field label="1.6 km run time" hint="Standard: 8:00 or faster" wide>
          <div className="fp-run">
            <input type="number" min="3" max="30" placeholder="min" value={form.runMin} onChange={set('runMin')}
              disabled={form.cannotRun} required={!form.cannotRun} aria-label="Minutes" />
            <span>:</span>
            <input type="number" min="0" max="59" placeholder="sec" value={form.runSec} onChange={set('runSec')}
              disabled={form.cannotRun} aria-label="Seconds" />
            <label className="fp-check">
              <input type="checkbox" checked={form.cannotRun} onChange={e => setValue('cannotRun')(e.target.checked)} />
              I can&apos;t run 1.6 km non-stop yet
            </label>
          </div>
        </Field>
        <Field label="Push-ups in 2 min" hint="Standard: 15"><input type="number" min="0" max="200" value={form.pushups} onChange={set('pushups')} required /></Field>
        <Field label="Sit-ups in 2 min" hint="Standard: 20"><input type="number" min="0" max="200" value={form.situps} onChange={set('situps')} required /></Field>
        <Field label="Chin-ups (max)" hint="Standard: 3"><input type="number" min="0" max="60" value={form.chinups} onChange={set('chinups')} required /></Field>
        <Field label="Ditch crossing (7 ft 4 in)" wide>
          <Chips name="Ditch crossing" options={DITCH_OPTIONS} value={form.ditch} onChange={setValue('ditch')} />
        </Field>
      </Group>

      <Group step="3" title="Your schedule">
        <Field label="Weeks until your test">
          <select value={form.weeksUntilTest} onChange={set('weeksUntilTest')}>
            {WEEK_OPTIONS.map(w => <option key={w} value={w}>{w} weeks</option>)}
          </select>
        </Field>
        <Field label="Current activity level">
          <select value={form.activityLevel} onChange={set('activityLevel')} required>
            <option value="" disabled>Choose…</option>
            {ACTIVITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
        <Field label="Training days per week" wide>
          <Chips name="Training days" value={form.daysPerWeek} onChange={setValue('daysPerWeek')}
            options={DAY_OPTIONS.map(d => ({ value: d, label: `${d} days` }))} />
        </Field>
        <Field label="Time per session" wide>
          <Chips name="Session length" value={form.sessionMinutes} onChange={setValue('sessionMinutes')}
            options={SESSION_OPTIONS.map(m => ({ value: m, label: `${m} min` }))} />
        </Field>
        <Field label="Where can you train?" hint="Choose all that apply" wide>
          <Chips name="Equipment" multi options={EQUIPMENT_OPTIONS} value={form.equipment} onChange={setValue('equipment')} />
        </Field>
      </Group>

      <Group step="4" title="Health & safety">
        <Field label="Has a doctor ever said you have a heart condition, or do you get chest pain, dizziness or fainting during exercise?" wide>
          <Chips name="Medical warning signs" value={form.medicalFlag} onChange={setValue('medicalFlag')}
            options={[{ value: false, label: 'No' }, { value: true, label: 'Yes' }]} />
        </Field>
        <Field label="Injuries or pain (optional)" hint={`${form.injuries.length}/300 · e.g. "knee pain when running downhill"`} wide>
          <textarea rows="2" maxLength="300" value={form.injuries} onChange={set('injuries')}
            placeholder="Anything the plan should work around" />
        </Field>
      </Group>

      <div className="fp-actions">
        <span className="fp-quota">{remainingToday} of {dailyLimit} plans left today</span>
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>Cancel</button>}
        <button className="btn primary" disabled={busy || choiceMissing || remainingToday === 0}
          title={choiceMissing ? 'Answer the ditch, activity level and health questions' : undefined}>
          Generate my plan
        </button>
      </div>
    </form>
  );
}
