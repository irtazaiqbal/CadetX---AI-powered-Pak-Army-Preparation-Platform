// PMA Long Course preliminary physical test — the five mandatory events.
// A candidate must pass ALL five at AS&RC. Standards follow past official PMA notices;
// if a new course notice changes them, update the `standard` values here only.
//
// IMAGES: put pictures in  frontend/public/images/  and write the path in `image`,
// e.g. image: '/images/fitness-run.jpg'. While `image` is empty a placeholder is shown.

export const FITNESS_ACTIVITIES = [
  {
    id: 'run',
    title: '1.6 km (1 mile) Run',
    standard: 'Within 8 minutes',
    summary: 'Steady pacing, rhythmic breathing',
    image: '/images/stage-fitness.jpg',
    tags: ['Endurance', 'Pacing', '≈ 5:00 per km'],
    overview:
      'The run is usually the event candidates fail most. 1.6 km in 8 minutes means holding about 5 minutes per kilometre (roughly 2 minutes per 400 m lap) from start to finish.',
    technique: [
      'Run tall: head up, eyes forward, shoulders relaxed and down.',
      'Land under your hips with short, quick steps rather than long strides.',
      'Swing arms front-to-back at about 90°, not across your chest.',
      'Breathe in a steady rhythm, e.g. in for 2–3 steps, out for 2–3 steps.'
    ],
    passTips: [
      'Do not sprint the start. Aim for even laps of about 2:00 each on a 400 m track.',
      'Hold your pace in laps 2 and 3, where most candidates slow down.',
      'Save your sprint for the last 200 m.',
      'Warm up for 10 minutes with light jogging and leg swings before your test.'
    ],
    mistakes: [
      'Starting too fast and burning out by the second lap.',
      'Running on your toes with very long strides, which tires your calves.',
      'Holding your breath or breathing shallowly.'
    ],
    plan: [
      { week: 'Weeks 1–2', work: 'Easy 2–3 km jog, 3 times a week. Build the habit, do not chase time.' },
      { week: 'Weeks 3–4', work: '4 × 400 m at target pace (2:00), 2 min rest between. Plus one easy 3 km run.' },
      { week: 'Weeks 5–6', work: '3 × 800 m at slightly faster than target (≈ 3:50), 3 min rest. One 4 km steady run.' },
      { week: 'Weeks 7–8', work: 'Full 1.6 km time trial once a week. Aim for 7:30 so you have a safety margin.' }
    ]
  },
  {
    id: 'pushups',
    title: 'Push-ups',
    standard: '15 in 2 minutes',
    summary: 'Tight core, full chest-to-floor reps',
    image: '/images/push up.jpg',
    tags: ['Upper body', 'Strength', 'Form counts'],
    overview:
      'Only clean reps are counted. Each push-up must go all the way down and come back to locked arms with your body kept straight.',
    technique: [
      'Hands slightly wider than shoulder-width, fingers pointing forward.',
      'Body in one straight line from head to heels — squeeze your glutes and abs.',
      'Lower until your chest is close to the floor, elbows at about 45° from your body.',
      'Push back up until your arms are fully straight before starting the next rep.'
    ],
    passTips: [
      'Do the first 10 at a steady pace, then rest briefly in the top position if needed.',
      'You can pause at the top (arms straight) — do not rest on the ground.',
      'Aim to finish 15 within the first minute so you have time spare.',
      'Listen to the assessor\'s count; a rep that is not full depth may not be counted.'
    ],
    mistakes: [
      'Hips sagging or sticking up in the air.',
      'Half reps that do not go low enough or do not lock out at the top.',
      'Elbows flaring straight out to the sides, which strains the shoulders.'
    ],
    plan: [
      { week: 'Weeks 1–2', work: 'If you cannot do 10: knee or incline push-ups, 4 sets × max reps, 3 days a week.' },
      { week: 'Weeks 3–4', work: 'Full push-ups, 5 sets of 60–70% of your max, 90 s rest.' },
      { week: 'Weeks 5–6', work: 'Add a "ladder": 1, 2, 3, 4, 5 reps with 15 s rest, repeat 2–3 times.' },
      { week: 'Weeks 7–8', work: 'Weekly 2-minute test. Target 25+ reps for a safe margin.' }
    ]
  },
  {
    id: 'situps',
    title: 'Sit-ups',
    standard: '20 in 2 minutes',
    summary: 'Controlled pace, brace abs',
    image: '/images/situp.jpg',
    tags: ['Core', 'Endurance', 'Steady rhythm'],
    overview:
      'Sit-ups test core endurance. The exact style (hand position, feet held or not) is announced by the assessor, so practise the common version and follow their instructions on the day.',
    technique: [
      'Lie on your back, knees bent, feet flat on the ground (often held by a partner).',
      'Hands crossed on your chest or lightly behind your head — do not pull your neck.',
      'Curl up using your abs until your elbows reach your thighs or knees.',
      'Lower under control until your shoulder blades touch the ground.'
    ],
    passTips: [
      'Keep a steady rhythm of about one rep every 3–4 seconds.',
      'Breathe out on the way up, in on the way down.',
      'If you need a rest, rest in the up position, not lying flat.',
      'Ask or listen for the required hand and foot position before you start.'
    ],
    mistakes: [
      'Pulling on your head or neck with your hands.',
      'Bouncing off the floor using momentum.',
      'Not coming up far enough, so the rep is not counted.'
    ],
    plan: [
      { week: 'Weeks 1–2', work: '3 sets × 15 sit-ups plus 3 × 30 s plank, 3 days a week.' },
      { week: 'Weeks 3–4', work: '4 sets × 20 sit-ups, plus leg raises 3 × 12.' },
      { week: 'Weeks 5–6', work: '2-minute sets at test pace, twice per session.' },
      { week: 'Weeks 7–8', work: 'Weekly 2-minute test. Target 35+ reps.' }
    ]
  },
  {
    id: 'chinups',
    title: 'Chin-ups / Pull-ups',
    standard: '3 in 2 minutes',
    summary: 'Engage lats, chin over bar',
    image: '/images/pullup.jpg',
    tags: ['Back', 'Grip', 'Strict form'],
    overview:
      'Only 3 reps are needed, but many candidates cannot do even one strict rep. Start training this early — upper-body pulling strength takes weeks to build.',
    technique: [
      'Start from a full, still hang with arms straight.',
      'Pull your shoulder blades down and back, then pull with your back and arms.',
      'Bring your chin clearly above the bar.',
      'Lower slowly to a full hang before the next rep.'
    ],
    passTips: [
      'Do not swing or kick your legs — swinging reps may not be counted.',
      'Use the grip the assessor asks for; practise both palms-toward-you and palms-away.',
      'Take a breath at the bottom between reps — you have 2 minutes for only 3.',
      'Dry your hands before gripping the bar.'
    ],
    mistakes: [
      'Kipping or swinging to get up.',
      'Chin not clearing the bar.',
      'Starting the next rep before reaching a full hang.'
    ],
    plan: [
      { week: 'Weeks 1–2', work: 'Dead hangs 3 × 20–30 s and slow "negatives": jump up, lower over 5 s, 5 reps.' },
      { week: 'Weeks 3–4', work: 'Negatives 4 × 5 plus inverted rows (under a table or low bar) 3 × 10.' },
      { week: 'Weeks 5–6', work: 'Singles: 5–8 sets of 1 strict rep, 60–90 s rest.' },
      { week: 'Weeks 7–8', work: 'Sets of 2–4 strict reps. Target 6+ reps for a safe margin.' }
    ]
  },
  {
    id: 'ditch',
    title: 'Ditch Crossing',
    standard: 'Clear 7 ft 4 in wide, 4 ft deep',
    summary: 'Build speed, launch off strong leg',
    image: '/images/ditch crossing.jpg',
    tags: ['Power', 'Long jump', 'Confidence'],
    overview:
      'You must jump across a ditch about 7 ft 4 in (2.24 m) wide and 4 ft deep. It is a running long jump — speed and a confident take-off matter more than raw strength.',
    technique: [
      'Take a run-up of 8–10 strides and build speed steadily.',
      'Plant your take-off foot firmly near the edge without slowing down.',
      'Drive your opposite knee and both arms forward and up.',
      'Land on both feet with knees bent, leaning forward so you do not fall back.'
    ],
    passTips: [
      'Know your take-off leg — practise from the same leg every time.',
      'Do not stop or stutter-step at the edge; commit to the jump.',
      'Look across the ditch to where you will land, not down into it.',
      'Practise jumping 2.5 m+ on flat ground so the real ditch feels easy.'
    ],
    mistakes: [
      'Slowing down just before the edge out of fear.',
      'Taking off too early, far back from the edge.',
      'Landing upright or on the heels and falling backwards.'
    ],
    plan: [
      { week: 'Weeks 1–2', work: 'Standing broad jumps 4 × 5 and squats 3 × 12.' },
      { week: 'Weeks 3–4', work: 'Short run-up long jumps on grass or sand, mark 2.24 m with two lines.' },
      { week: 'Weeks 5–6', work: 'Bounding drills 4 × 20 m, lunges 3 × 10 each leg.' },
      { week: 'Weeks 7–8', work: 'Full run-up jumps over a marked 2.5 m gap, 6–8 attempts per session.' }
    ]
  }
];

export const FITNESS_SAFETY_NOTE =
  'Warm up before every session, increase training gradually, and stop if you feel sharp pain, dizziness or chest pain. If you have a medical condition or an injury, check with a doctor before starting.';