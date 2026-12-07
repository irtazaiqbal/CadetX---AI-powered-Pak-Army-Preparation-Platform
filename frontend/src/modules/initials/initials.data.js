// Content for the Initials (AS&RC Initial Selection) page.
// IMAGES live in frontend/public/images/. Change `image` to use a different picture.

export const INITIAL_STAGES = [
  {
    id: 'mcq',
    step: '01',
    title: 'Computerized MCQ Tests',
    short: 'Verbal, Non-Verbal & Academic intelligence tests on computer.',
    image: '/images/initial.jpg',
    facts: ['3 tests', 'Timed', 'On screen']
  },
  {
    id: 'fitness',
    step: '02',
    title: 'Physical Fitness Test',
    short: 'Five mandatory events. You must pass all five on the day.',
    image: '/images/stage-fitness.jpg',
    facts: ['5 events', 'Pass all', '8-week plans']
  },
  {
    id: 'medical',
    step: '03',
    title: 'Medical & Interview',
    short: 'Initial medical screening and a preliminary interview.',
    image: '/images/stage-medical.svg',
    facts: ['Screening', 'Interview', 'Same visit']
  }
];

export const MCQ_TIPS = [
  'Questions come one after another on screen. Do not spend more than a minute on any one question.',
  'Verbal and Non-Verbal tests reward speed: practise daily with a timer.',
  'In Academic, revise Pakistan Studies, current affairs, basic Maths, English grammar and general science.',
  'Read every option before choosing. Many wrong options are close to the right one.'
];

export const INITIAL_MEDICAL_CHECKS = [
  { label: 'Minimum height', value: '5\'4" (162.5 cm) for PMA Long Course' },
  { label: 'Body weight & BMI', value: 'Proportionate to height and age per the military chart' },
  { label: 'Visual acuity', value: '6/6 (glasses permitted within prescribed limits)' },
  { label: 'Chest expansion', value: 'Minimum 31"–33" with 2 inches of expansion' },
  { label: 'Orthopaedic screen', value: 'No flat feet, knock-knees or carrying-angle defect' }
];

export const MEDICAL_TIPS = [
  'Sleep well the night before and avoid heavy food on the morning of the test.',
  'Bring your original documents and any prescription for glasses.',
  'Tell the doctor honestly about past injuries or operations.'
];

export const INITIAL_INTERVIEW_TOPICS = [
  {
    id: 'intro',
    title: 'Personal bio & academics',
    detail: 'A confident self-introduction: family background, education and your strengths.',
    tip: 'Prepare a clear 1-minute introduction and practise it aloud.'
  },
  {
    id: 'motivation',
    title: 'Motivation for the Pakistan Army',
    detail: 'Why you want to be a commissioned officer, and which arm or corps interests you.',
    tip: 'Give your own reasons. Avoid memorised answers.'
  },
  {
    id: 'affairs',
    title: 'Current affairs & Pakistan Studies',
    detail: 'National geography, borders, history and key world developments.',
    tip: 'Read a newspaper daily for at least a month before the test.'
  },
  {
    id: 'agility',
    title: 'Mental agility & bearing',
    detail: 'Quick arithmetic, honesty and staying calm under questioning.',
    tip: 'If you do not know an answer, say so politely. Never guess wildly.'
  }
];
