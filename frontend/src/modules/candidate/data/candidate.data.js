import { IMG } from '../../../shared/data/assets';
import { academicApi } from '../../initials';

// ---------------------------------------------------------------------------
// Candidate dashboard & Pakistan Army Officer Selection (PMA) training data.
// ---------------------------------------------------------------------------

export const SECTIONS = [
  {
    id: 'verbal',
    code: '01',
    label: 'Verbal intelligence',
    hint: 'Analogies, synonyms, coding-decoding & sentence logic',
    spec: '15 MCQs / session',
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

const FALLBACK_SUMMARY = {
  testsCompleted: 0,
  averageScore: null,
  bestScore: null,
  accuracy: null,
  streakDays: 0,
  questionCounts: { verbal: 0, nonverbal: 0, academic: 0 },
  academicProgress: { totalQuestions: 0, practicedUnique: 0, remainingQuestions: 0, completionPercent: 0 },
  verbalProgress: { totalQuestions: 0, practicedUnique: 0, remainingQuestions: 0, completionPercent: 0 },
  recent: []
};

export async function loadCandidateSummary() {
  try {
    return await academicApi.getSummary();
  } catch (_) {
    return FALLBACK_SUMMARY;
  }
}
