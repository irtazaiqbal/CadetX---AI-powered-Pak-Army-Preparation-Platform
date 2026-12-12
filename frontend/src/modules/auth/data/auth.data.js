// Images and copy for the sign-in / sign-up photo panel.
const DIR = '/images/auth';

// Left-panel message: "return" for sign-in and password reset, "join" for registration.
export const STORY = {
  return: {
    image: `${DIR}/hero-parade.jpg`,
    title: 'Discipline today. Command tomorrow.',
    text: 'Pick up where you left off. Your practice history, scores and eligibility report are saved and waiting for you.'
  },
  join: {
    image: `${DIR}/hero-exam.jpg`,
    title: 'Your journey to PMA Kakul starts here.',
    text: 'Check your eligibility, practise Initial Test MCQs and follow every stage of officer selection in one place.'
  }
};

// The four selection stages, shown as a strip at the bottom of the photo panel.
export const JOURNEY = [
  { label: 'Initial Tests', image: `${DIR}/step-initial.jpg` },
  { label: 'ISSB', image: `${DIR}/step-issb.jpg` },
  { label: 'Medical Board', image: `${DIR}/step-medical.jpg` },
  { label: 'PMA Kakul', image: `${DIR}/step-pma.jpg` }
];
