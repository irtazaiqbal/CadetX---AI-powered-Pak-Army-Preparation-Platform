import { IMG } from '../../shared/assets';
import { gkApi } from '../initials';

// ---------------------------------------------------------------------------
// Single place where candidate dashboard data comes from.
// ---------------------------------------------------------------------------

export const SECTIONS = [
  { id: 'verbal', code: '01', label: 'Verbal intelligence', hint: 'Analogies, synonyms and sentence logic', icon: 'book', image: IMG.sections.verbal },
  { id: 'nonverbal', code: '02', label: 'Non-verbal intelligence', hint: 'Patterns, series and spatial reasoning', icon: 'grid', image: IMG.sections.nonverbal },
  { id: 'academic', code: '03', label: 'Academic', hint: 'Mathematics, English and science', icon: 'layers', image: IMG.sections.academic },
  { id: 'gk', code: '04', label: 'General knowledge', hint: 'Pakistan affairs, Islamiat and current events', icon: 'globe', image: IMG.sections.gk }
];

const FALLBACK_SUMMARY = {
  testsCompleted: 0,
  averageScore: null,
  accuracy: null,
  streakDays: 0,
  questionCounts: { verbal: 0, nonverbal: 0, academic: 0, gk: 0 },
  recent: [] // { id, section, score, accuracy, takenAt }
};

export async function loadCandidateSummary() {
  try {
    return await gkApi.getSummary();
  } catch (_) {
    return FALLBACK_SUMMARY;
  }
}
