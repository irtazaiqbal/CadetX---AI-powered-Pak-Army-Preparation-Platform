const Category = require('../mcq/categories/Category');
const Question = require('../mcq/questions/Question');
const PracticeAttempt = require('./academic/PracticeAttempt');

const PRACTICE_BATCH_SIZE = 15;

const SECTION_CONFIG = {
  academic: {
    key: 'academic',
    slugs: ['academic', 'general-knowledge'],
    label: 'Academic'
  },
  verbal: {
    key: 'verbal',
    slugs: ['verbal'],
    label: 'Verbal Intelligence'
  },
  'non-verbal': {
    key: 'non-verbal',
    slugs: ['non-verbal'],
    label: 'Non-Verbal Intelligence'
  }
};

async function resolveCategoryIdsBySlug(slug) {
  const parents = await Category.find({ slug, isActive: true }).select('_id').lean();
  if (!parents.length) return [];

  const parentIds = parents.map(p => p._id);
  const children = await Category.find({ parent: { $in: parentIds }, isActive: true }).select('_id').lean();
  return [...parentIds, ...children.map(c => c._id)];
}

async function resolveSectionCategoryIds(slugs) {
  const lists = await Promise.all(slugs.map(resolveCategoryIdsBySlug));
  const unique = new Map();
  for (const id of lists.flat()) {
    unique.set(String(id), id);
  }
  return [...unique.values()];
}

function buildSectionQuestionFilter(allIds) {
  if (!allIds.length) return { _id: null };
  return {
    status: 'published',
    $or: [{ category: { $in: allIds } }, { subcategory: { $in: allIds } }]
  };
}

async function getOrderedSectionQuestions(sectionKey) {
  const config = SECTION_CONFIG[sectionKey];
  if (!config) return [];

  const allIds = await resolveSectionCategoryIds(config.slugs);
  if (!allIds.length) return [];

  return Question.find(buildSectionQuestionFilter(allIds))
    .populate('category', 'name slug')
    .populate('subcategory', 'name slug')
    .sort({ 'source.document': 1, 'source.pageNumber': 1, createdAt: 1, _id: 1 })
    .lean();
}

function buildPracticeCounts(attempts) {
  const counts = new Map();
  for (const attempt of attempts) {
    for (const item of attempt.items || []) {
      const key = String(item.question);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

// Serves the next 15 least-practiced MCQs for a section in deterministic order.
async function getNextSectionBatch(userId, sectionKey, batchSize = PRACTICE_BATCH_SIZE) {
  const config = SECTION_CONFIG[sectionKey];
  if (!config) {
    const err = new Error('Unknown practice section.');
    err.status = 400;
    throw err;
  }

  const [ordered, attempts] = await Promise.all([
    getOrderedSectionQuestions(sectionKey),
    PracticeAttempt.find({ user: userId, section: { $in: config.slugs } })
      .select('items.question')
      .lean()
  ]);

  const totalAvailable = ordered.length;
  if (totalAvailable === 0) {
    return {
      section: config.label,
      batchSize,
      totalAvailable: 0,
      practicedUnique: 0,
      remainingBeforeBatch: 0,
      questions: []
    };
  }

  const practiceCounts = buildPracticeCounts(attempts);
  const practicedUnique = ordered.filter(q => practiceCounts.has(String(q._id))).length;
  const remainingBeforeBatch = totalAvailable - practicedUnique;

  const ranked = ordered
    .map((q, idx) => ({ q, idx, times: practiceCounts.get(String(q._id)) || 0 }))
    .sort((a, b) => (a.times !== b.times ? a.times - b.times : a.idx - b.idx))
    .slice(0, Math.min(batchSize, totalAvailable));

  const questions = ranked.map(({ q }) => ({
    _id: q._id,
    questionText: q.questionText,
    options: (q.options || []).map(o => ({ key: o.key, text: o.text })),
    difficulty: q.difficulty,
    category: q.category ? { _id: q.category._id, name: q.category.name } : null,
    subcategory: q.subcategory ? { _id: q.subcategory._id, name: q.subcategory.name } : null
  }));

  return {
    section: config.label,
    batchSize,
    totalAvailable,
    practicedUnique,
    remainingBeforeBatch,
    questions
  };
}

async function gradeAndSaveSectionAttempt({ userId, sectionKey, answers, durationSeconds = 0 }) {
  const config = SECTION_CONFIG[sectionKey];
  if (!config) {
    const err = new Error('Unknown practice section.');
    err.status = 400;
    throw err;
  }

  const allIds = await resolveSectionCategoryIds(config.slugs);
  if (!allIds.length) {
    const err = new Error(`${config.label} category is not configured.`);
    err.status = 404;
    throw err;
  }

  const seen = new Set();
  const ordered = [];
  for (const item of answers) {
    if (seen.has(item.questionId)) continue;
    seen.add(item.questionId);
    ordered.push({
      questionId: item.questionId,
      selectedOption: item.selectedOption || null
    });
  }

  const [docs, totalAvailable] = await Promise.all([
    Question.find({
      _id: { $in: ordered.map(a => a.questionId) },
      ...buildSectionQuestionFilter(allIds)
    })
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .lean(),
    Question.countDocuments(buildSectionQuestionFilter(allIds))
  ]);

  const byId = new Map(docs.map(doc => [String(doc._id), doc]));

  const results = [];
  const attemptItems = [];
  let answeredCount = 0;
  let correctCount = 0;

  for (const entry of ordered) {
    const q = byId.get(entry.questionId);
    if (!q) continue;

    const selectedOption = entry.selectedOption || null;
    const isCorrect = selectedOption !== null && selectedOption === q.correctAnswer;

    if (selectedOption !== null) answeredCount += 1;
    if (isCorrect) correctCount += 1;

    attemptItems.push({
      question: q._id,
      selectedOption,
      correctAnswer: q.correctAnswer,
      isCorrect
    });

    results.push({
      questionId: q._id,
      questionText: q.questionText,
      options: (q.options || []).map(o => ({ key: o.key, text: o.text })),
      selectedOption,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanation: q.explanation || '',
      difficulty: q.difficulty || 'unclassified',
      categoryName: q.category?.name || config.label,
      subcategoryName: q.subcategory?.name || ''
    });
  }

  if (results.length === 0) {
    const err = new Error(`No valid published ${config.label} questions were found for this submission.`);
    err.status = 400;
    throw err;
  }

  const totalQuestions = results.length;
  const wrongCount = answeredCount - correctCount;
  const unansweredCount = totalQuestions - answeredCount;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const attempt = await PracticeAttempt.create({
    user: userId,
    section: config.key,
    sectionLabel: config.label,
    totalQuestions,
    answeredCount,
    correctCount,
    score,
    accuracy,
    durationSeconds,
    items: attemptItems
  });

  const allAttempts = await PracticeAttempt.find({
    user: userId,
    section: { $in: config.slugs }
  })
    .select('items.question')
    .lean();

  const practicedSet = new Set();
  for (const a of allAttempts) {
    for (const item of a.items || []) practicedSet.add(String(item.question));
  }
  const practicedUnique = Math.min(practicedSet.size, totalAvailable);

  return {
    attemptId: attempt._id,
    section: config.label,
    summary: {
      totalQuestions,
      answeredCount,
      correctCount,
      wrongCount,
      unansweredCount,
      score,
      accuracy,
      durationSeconds,
      takenAt: attempt.createdAt
    },
    progress: {
      totalAvailable,
      practicedUnique,
      remainingQuestions: Math.max(0, totalAvailable - practicedUnique),
      completionPercent: totalAvailable > 0 ? Math.round((practicedUnique / totalAvailable) * 100) : 0
    },
    results
  };
}

function computeStreakDays(attempts) {
  if (!attempts.length) return 0;

  const uniqueDays = [...new Set(attempts.map(a => new Date(a.createdAt).toISOString().slice(0, 10)))].sort((a, b) =>
    b.localeCompare(a)
  );

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i += 1) {
    const prev = new Date(`${uniqueDays[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${uniqueDays[i]}T00:00:00Z`).getTime();
    if (prev - curr === 86400000) streak += 1;
    else break;
  }
  return streak;
}

function computeSectionProgress(attempts, slugs, totalQuestions) {
  const practicedSet = new Set();
  for (const a of attempts) {
    if (!slugs.includes(a.section)) continue;
    for (const item of a.items || []) practicedSet.add(String(item.question));
  }
  const practicedUnique = Math.min(practicedSet.size, totalQuestions);
  return {
    totalQuestions,
    practicedUnique,
    remainingQuestions: Math.max(0, totalQuestions - practicedUnique),
    completionPercent: totalQuestions > 0 ? Math.round((practicedUnique / totalQuestions) * 100) : 0
  };
}

async function getAllSectionCounts() {
  const [verbalIds, nonverbalIds, academicIds] = await Promise.all([
    resolveSectionCategoryIds(SECTION_CONFIG.verbal.slugs),
    resolveSectionCategoryIds(SECTION_CONFIG['non-verbal'].slugs),
    resolveSectionCategoryIds(SECTION_CONFIG.academic.slugs)
  ]);

  const [verbal, nonverbal, academic] = await Promise.all([
    verbalIds.length ? Question.countDocuments(buildSectionQuestionFilter(verbalIds)) : 0,
    nonverbalIds.length ? Question.countDocuments(buildSectionQuestionFilter(nonverbalIds)) : 0,
    academicIds.length ? Question.countDocuments(buildSectionQuestionFilter(academicIds)) : 0
  ]);

  return { verbal, nonverbal, academic };
}

async function getCandidateSummary(userId) {
  const [questionCounts, attempts] = await Promise.all([
    getAllSectionCounts(),
    PracticeAttempt.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .select('section sectionLabel score accuracy createdAt totalQuestions correctCount durationSeconds items.question')
      .lean()
  ]);

  const testsCompleted = attempts.length;
  const averageScore = testsCompleted
    ? Math.round(attempts.reduce((sum, item) => sum + item.score, 0) / testsCompleted)
    : null;
  const bestScore = testsCompleted ? Math.max(...attempts.map(item => item.score)) : null;
  const accuracy = testsCompleted
    ? Math.round(attempts.reduce((sum, item) => sum + item.accuracy, 0) / testsCompleted)
    : null;

  return {
    testsCompleted,
    averageScore,
    bestScore,
    accuracy,
    streakDays: computeStreakDays(attempts),
    questionCounts,
    academicProgress: computeSectionProgress(attempts, SECTION_CONFIG.academic.slugs, questionCounts.academic),
    verbalProgress: computeSectionProgress(attempts, SECTION_CONFIG.verbal.slugs, questionCounts.verbal),
    recent: attempts.slice(0, 20).map(item => ({
      id: item._id,
      section: item.sectionLabel === 'General Knowledge' ? 'Academic' : item.sectionLabel,
      score: item.score,
      accuracy: item.accuracy,
      totalQuestions: item.totalQuestions,
      correctCount: item.correctCount,
      durationSeconds: item.durationSeconds,
      takenAt: item.createdAt
    }))
  };
}

module.exports = {
  PRACTICE_BATCH_SIZE,
  SECTION_CONFIG,
  getNextSectionBatch,
  gradeAndSaveSectionAttempt,
  getCandidateSummary
};
