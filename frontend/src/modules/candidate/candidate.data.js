import { IMG } from '../../shared/assets';
import { academicApi } from '../initials';

// ---------------------------------------------------------------------------
// Candidate dashboard & Pakistan Army Officer Selection (PMA) training data.
// ---------------------------------------------------------------------------

export const SECTIONS = [
  {
    id: 'verbal',
    code: '01',
    label: 'Verbal intelligence',
    hint: 'Analogies, synonyms, coding-decoding & sentence logic',
    spec: '84 MCQs · 30 min',
    icon: 'book',
    image: IMG.sections.verbal
  },
  {
    id: 'nonverbal',
    code: '02',
    label: 'Non-verbal intelligence',
    hint: 'Figure series, patterns & spatial reasoning',
    spec: '64 MCQs · 30 min',
    icon: 'grid',
    image: IMG.sections.nonverbal
  },
  {
    id: 'academic',
    code: '03',
    label: 'Academic',
    hint: 'Mathematics, English, Sciences & General Knowledge',
    spec: '15 MCQs / session',
    icon: 'layers',
    image: IMG.sections.academic
  }
];

export const ARMY_TRAINING_STAGES = [
  {
    step: '01',
    id: 'initials',
    title: 'Initial Selection (AS&RC)',
    badge: 'Active phase',
    tone: 'good',
    summary: 'Computerized MCQ tests, Physical Fitness Test (PFT), Initial Medical & Preliminary Interview.'
  },
  {
    step: '02',
    id: 'issb',
    title: 'ISSB Assessment (4 Days)',
    badge: 'Next stage',
    tone: 'warn',
    summary: 'Psychologist battery, GTO outdoor command tasks & Deputy President interview.'
  },
  {
    step: '03',
    id: 'issb',
    title: 'Final Medical Board (CMH)',
    badge: 'Clearance',
    tone: 'neutral',
    summary: 'Comprehensive specialist medical screening at CMH & GHQ merit selection.'
  },
  {
    step: '04',
    id: 'issb',
    title: 'PMA Kakul Training',
    badge: 'Commissioning',
    tone: 'neutral',
    summary: '2-year PMA Long Course training across drill, tactics, leadership & academics.'
  }
];

export const INITIAL_PFT_TESTS = [
  { id: 'run', title: '1.6 km (1 Mile) Run', standard: 'Within 8 minutes', detail: 'Timed endurance run on track.' },
  { id: 'pullups', title: 'Pull-ups', standard: 'Minimum 3 reps', detail: 'Full dead-hang chin-over-bar repetitions.' },
  { id: 'pushups', title: 'Push-ups', standard: 'Minimum 15 reps / 2 min', detail: 'Controlled posture with full chest-down reps.' },
  { id: 'situps', title: 'Sit-ups (Crunches)', standard: 'Minimum 20 reps / 2 min', detail: 'Hands behind head, elbows touching knees.' },
  { id: 'ditch', title: 'Ditch Crossing', standard: '7 ft 4 in × 7 ft 4 in', detail: 'Clean running leap across standard obstacle ditch.' }
];

export const INITIAL_MEDICAL_CHECKS = [
  { label: 'Minimum height', value: "5'4\" (162.5 cm) for PMA Long Course" },
  { label: 'Body weight & BMI', value: 'Proportionate to height and age per military chart' },
  { label: 'Visual acuity', value: '6/6 (glasses permitted within prescribed limits)' },
  { label: 'Chest expansion', value: 'Minimum 31" – 33" (2 inches expansion)' },
  { label: 'Orthopedic screen', value: 'No flat feet, knock-knees, or carrying angle defect' }
];

export const INITIAL_INTERVIEW_TOPICS = [
  { id: 'intro', title: 'Personal Bio & Academics', detail: 'Confident self-introduction, family background, and strengths.' },
  { id: 'motivation', title: 'Motivation for Pak Army', detail: 'Clarity on joining as a commissioned officer and preferred corps.' },
  { id: 'affairs', title: 'Current Affairs & Pak Studies', detail: 'National geography, borders, and key global developments.' },
  { id: 'situational', title: 'Mental Agility', detail: 'Quick arithmetic, honesty, and calm bearing under questioning.' }
];

const FALLBACK_SUMMARY = {
  testsCompleted: 0,
  averageScore: null,
  bestScore: null,
  accuracy: null,
  streakDays: 0,
  questionCounts: { verbal: 0, nonverbal: 0, academic: 0 },
  academicProgress: { totalQuestions: 0, practicedUnique: 0, remainingQuestions: 0, completionPercent: 0 },
  recent: []
};

export async function loadCandidateSummary() {
  try {
    return await academicApi.getSummary();
  } catch (_) {
    return FALLBACK_SUMMARY;
  }
}
