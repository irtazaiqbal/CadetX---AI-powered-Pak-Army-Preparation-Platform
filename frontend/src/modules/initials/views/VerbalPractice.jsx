import SectionPractice from '../components/SectionPractice';
import { verbalApi } from '../services/verbal.api';

const VERBAL_CONFIG = {
  label: 'Verbal Intelligence',
  breadcrumb: 'Verbal Intelligence Practice (15 MCQs)',
  sessionTitle: 'Verbal Practice',
  resultSubtitle: 'Verbal Intelligence',
  icon: 'book',
  emptyTitle: 'No Verbal Intelligence questions published yet',
  emptyText: 'Once an administrator publishes Verbal Intelligence MCQs, your 15-question practice sessions will start here.'
};

export default function VerbalPractice({ onBack, onComplete }) {
  return <SectionPractice config={VERBAL_CONFIG} api={verbalApi} onBack={onBack} onComplete={onComplete} />;
}
