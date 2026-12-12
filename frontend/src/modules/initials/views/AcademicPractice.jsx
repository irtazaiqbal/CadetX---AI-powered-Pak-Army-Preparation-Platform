import SectionPractice from '../components/SectionPractice';
import { academicApi } from '../services/academic.api';

const ACADEMIC_CONFIG = {
  label: 'Academic',
  breadcrumb: 'Academic Practice (15 MCQs)',
  sessionTitle: 'Academic Practice',
  resultSubtitle: 'Academic (Includes General Knowledge)',
  icon: 'layers',
  emptyTitle: 'No Academic questions published yet',
  emptyText: 'Once an administrator publishes Academic or General Knowledge MCQs, your 15-question practice sessions will start here.'
};

export default function AcademicPractice({ onBack, onComplete }) {
  return <SectionPractice config={ACADEMIC_CONFIG} api={academicApi} onBack={onBack} onComplete={onComplete} />;
}
