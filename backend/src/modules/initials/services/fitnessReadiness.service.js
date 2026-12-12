// Rule-based readiness check for the PMA preliminary physical test (no AI involved).
// Compares the candidate's current results with the official standard and a "safe" target
// (a margin above the standard). Keep these values in step with
// frontend/src/modules/initials/data/fitness.data.js.

const STANDARDS = {
  run: { label: '1.6 km run', standard: 480, target: 450, lowerIsBetter: true },   // seconds: 8:00 / 7:30
  pushups: { label: 'Push-ups (2 min)', standard: 15, target: 25 },
  situps: { label: 'Sit-ups (2 min)', standard: 20, target: 35 },
  chinups: { label: 'Chin-ups', standard: 3, target: 6 },
  ditch: { label: 'Ditch crossing (7 ft 4 in)', standard: 'Clear the ditch', target: 'Clear it confidently' }
};

const STATUS_RANK = { 'not-ready': 0, borderline: 1, ready: 2 };

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function numericEvent(key, current) {
  const rule = STANDARDS[key];
  let status;
  if (rule.lowerIsBetter) {
    status = current == null || current > rule.standard ? 'not-ready' : current > rule.target ? 'borderline' : 'ready';
  } else {
    status = current < rule.standard ? 'not-ready' : current < rule.target ? 'borderline' : 'ready';
  }
  const show = v => (rule.lowerIsBetter ? formatTime(v) : String(v));
  const currentText = current == null ? 'Cannot complete yet' : show(current);
  let note;
  if (status === 'not-ready') {
    note = current == null
      ? `Build up to running 1.6 km non-stop, then work down to ${show(rule.standard)}.`
      : rule.lowerIsBetter
        ? `${current - rule.standard} s slower than the standard.`
        : `${rule.standard - current} more rep(s) needed to pass.`;
  } else if (status === 'borderline') {
    note = `Passing, but below the safe target of ${show(rule.target)}.`;
  } else {
    note = 'At or above the safe target. Maintain it.';
  }
  return { key, label: rule.label, current: currentText, standard: show(rule.standard), target: show(rule.target), status, note };
}

// input: validated request body. Returns events sorted weakest first, plus BMI.
function computeReadiness(input) {
  const events = [
    numericEvent('run', input.runSeconds),
    numericEvent('pushups', input.pushups),
    numericEvent('situps', input.situps),
    numericEvent('chinups', input.chinups),
    {
      key: 'ditch',
      label: STANDARDS.ditch.label,
      current: { confident: 'Can clear it confidently', unsure: 'Not sure / sometimes', never: 'Never tried' }[input.ditch],
      standard: STANDARDS.ditch.standard,
      target: STANDARDS.ditch.target,
      status: { confident: 'ready', unsure: 'borderline', never: 'not-ready' }[input.ditch],
      note: input.ditch === 'confident' ? 'Keep practising the run-up and landing.' : 'Needs jump power, run-up timing and landing practice.'
    }
  ];

  const heightM = input.heightCm / 100;
  const bmi = Math.round((input.weightKg / (heightM * heightM)) * 10) / 10;
  const order = [...events].sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]);

  return {
    events,
    bmi,
    priorities: order.filter(e => e.status !== 'ready').map(e => e.key),
    readyCount: events.filter(e => e.status === 'ready').length
  };
}

module.exports = { computeReadiness, STANDARDS, formatTime };
