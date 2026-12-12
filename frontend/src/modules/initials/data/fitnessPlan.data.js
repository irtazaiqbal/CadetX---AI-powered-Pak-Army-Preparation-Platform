// Options for the personalised fitness plan form.

export const DITCH_OPTIONS = [
  { value: 'confident', label: 'I can clear it' },
  { value: 'unsure', label: 'Not sure' },
  { value: 'never', label: 'Never tried' }
];

export const WEEK_OPTIONS = Array.from({ length: 15 }, (_, i) => i + 2); // 2–16 weeks
export const DAY_OPTIONS = [3, 4, 5, 6];
export const SESSION_OPTIONS = [30, 45, 60, 90];

export const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Not exercising regularly' },
  { value: 'light', label: '1–2 days a week' },
  { value: 'moderate', label: '3–4 days a week' },
  { value: 'active', label: '5+ days a week' }
];

export const EQUIPMENT_OPTIONS = [
  { value: 'track', label: 'Track / open ground' },
  { value: 'pullup_bar', label: 'Pull-up bar' },
  { value: 'gym', label: 'Gym' },
  { value: 'home', label: 'Home only' }
];

export const STATUS_LABEL = { 'not-ready': 'Not ready', borderline: 'Borderline', ready: 'Ready' };

export const GENERATING_STEPS = [
  'Comparing your results with the PMA standards…',
  'Finding your weakest events…',
  'Planning your weekly sessions…',
  'Adding checkpoints, recovery and nutrition tips…'
];

export function emptyPlanForm(defaults) {
  return {
    age: defaults?.age ?? '',
    gender: defaults?.gender ?? 'Male',
    heightCm: defaults?.heightCm ?? '',
    weightKg: defaults?.weightKg ?? '',
    runMin: '', runSec: '', cannotRun: false,
    pushups: '', situps: '', chinups: '',
    ditch: '',
    weeksUntilTest: 8, daysPerWeek: 4, sessionMinutes: 45,
    activityLevel: '', equipment: [],
    injuries: '', medicalFlag: null
  };
}

// Form state from a saved plan's inputs (for "Create a new plan" with the previous answers).
export function formFromInputs(inputs) {
  const run = inputs.runSeconds;
  return {
    ...emptyPlanForm(inputs),
    runMin: run == null ? '' : Math.floor(run / 60),
    runSec: run == null ? '' : run % 60,
    cannotRun: run == null,
    pushups: inputs.pushups, situps: inputs.situps, chinups: inputs.chinups,
    ditch: inputs.ditch,
    weeksUntilTest: inputs.weeksUntilTest, daysPerWeek: inputs.daysPerWeek, sessionMinutes: inputs.sessionMinutes,
    activityLevel: inputs.activityLevel, equipment: inputs.equipment || [],
    injuries: inputs.injuries || '', medicalFlag: null
  };
}

// Form state -> API payload (numbers, run time in seconds).
export function toPayload(f) {
  return {
    age: Number(f.age), gender: f.gender, heightCm: Number(f.heightCm), weightKg: Number(f.weightKg),
    runSeconds: f.cannotRun ? null : Number(f.runMin) * 60 + Number(f.runSec || 0),
    pushups: Number(f.pushups), situps: Number(f.situps), chinups: Number(f.chinups),
    ditch: f.ditch,
    weeksUntilTest: Number(f.weeksUntilTest), daysPerWeek: Number(f.daysPerWeek), sessionMinutes: Number(f.sessionMinutes),
    activityLevel: f.activityLevel, equipment: f.equipment,
    injuries: f.injuries.trim(), medicalFlag: f.medicalFlag === true
  };
}
