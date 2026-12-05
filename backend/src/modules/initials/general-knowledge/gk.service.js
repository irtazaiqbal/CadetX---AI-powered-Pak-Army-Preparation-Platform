const Category = require('../../mcq/categories/Category');
const Question = require('../../mcq/questions/Question');
const PracticeAttempt = require('./PracticeAttempt');

const GK_SLUG = 'general-knowledge';
const MODULE_SIZE = 10;

// Maps seeded category slugs to frontend section keys.
const SLUG_TO_SECTION = {
  verbal: 'verbal',
  'non-verbal': 'nonverbal',
  academic: 'academic',
  'general-knowledge': 'gk'
};

async function resolveSectionCategoryIds(parentSlug) {
  const parent = await Category.findOne({ slug: parentSlug, parent: null, isActive: true }).lean();
  if (!parent) return { parent: null, allIds: [] };

  const children = await Category.find({ parent: parent._id, isActive: true }).select('_id').lean();
  const allIds = [parent._id, ...children.map(c => c._id)];
  return { parent, allIds };
}

function buildSectionQuestionFilter(allIds) {
  return {
    status: 'published',
    $or: [{ category: { $in: allIds } }, { subcategory: { $in: allIds } }]
  };
}

// Deterministic book order: source document -> page number -> creation order.
async function getOrderedGKQuestions() {
  const { parent, allIds } = await resolveSectionCategoryIds(GK_SLUG);
  if (!parent || allIds.length === 0) return [];

  return Question.find(buildSectionQuestionFilter(allIds))
    .populate('category', 'name slug')
    .populate('subcategory', 'name slug')
    .sort({ 'source.document': 1, 'source.pageNumber': 1, createdAt: 1, _id: 1 })
    .lean();
}

function buildModulesList(totalQuestions, attempts) {
  const totalModules = totalQuestions === 0 ? 0 : Math.ceil(totalQuestions / MODULE_SIZE);

  // Group candidate attempts by moduleNumber (already sorted newest first).
  const attemptsByModule = new Map();
  for (const attempt of attempts) {
    const mod = attempt.moduleNumber || 1;
    if (!attemptsByModule.has(mod)) attemptsByModule.set(mod, []);
    attemptsByModule.get(mod).push(attempt);
  }

  const modules = [];
  for (let m = 1; m <= totalModules; m += 1) {
    const rangeStart = (m - 1) * MODULE_SIZE + 1;
    const rangeEnd = Math.min(m * MODULE_SIZE, totalQuestions);
    const questionCount = rangeEnd - rangeStart + 1;
    const modAttempts = attemptsByModule.get(m) || [];
    const latest = modAttempts[0] || null;
    const previous = modAttempts[1] || null;
    const bestScore = modAttempts.length ? Math.max(...modAttempts.map(a => a.score)) : null;
    const bestCorrect = modAttempts.length ? Math.max(...modAttempts.map(a => a.correctCount)) : 0;

    modules.push({
      moduleNumber: m,
      title: `Module ${m}`,
      rangeStart,
      rangeEnd,
      questionCount,
      status: modAttempts.length > 0 ? 'completed' : 'not_started',
      attemptsCount: modAttempts.length,
      bestScore,
      bestCorrect,
      latestScore: latest ? latest.score : null,
      latestAccuracy: latest ? latest.accuracy : null,
      latestCorrect: latest ? latest.correctCount : null,
      latestTakenAt: latest ? latest.createdAt : null,
      scoreDelta: latest && previous ? latest.score - previous.score : null
    });
  }

  return { totalModules, modules };
}

function computeProgressMetrics(totalQuestions, modules, attempts) {
  const totalModules = modules.length;
  const completedModules = modules.filter(m => m.status === 'completed').length;
  const progressPercent = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;
  const masteredQuestions = modules.reduce((sum, m) => sum + (m.bestCorrect || 0), 0);

  const testsCompleted = attempts.length;
  const averageScore = testsCompleted
    ? Math.round(attempts.reduce((sum, item) => sum + item.score, 0) / testsCompleted)
    : null;
  const bestScore = testsCompleted ? Math.max(...attempts.map(item => item.score)) : null;
  const latestScore = testsCompleted ? attempts[0].score : null;
  const previousScore = testsCompleted > 1 ? attempts[1].score : null;
  const latestDelta = latestScore !== null && previousScore !== null ? latestScore - previousScore : null;
  const accuracy = testsCompleted
    ? Math.round(attempts.reduce((sum, item) => sum + item.accuracy, 0) / testsCompleted)
    : null;

  const nextModule = modules.find(m => m.status === 'not_started')?.moduleNumber || (totalModules > 0 ? 1 : null);

  return {
    totalQuestions,
    totalModules,
    completedModules,
    progressPercent,
    masteredQuestions,
    testsCompleted,
    averageScore,
    bestScore,
    latestScore,
    latestDelta,
    accuracy,
    nextModule
  };
}

async function getGKModulesOverview(userId) {
  const [ordered, attempts] = await Promise.all([
    getOrderedGKQuestions(),
    PracticeAttempt.find({ user: userId, section: GK_SLUG })
      .sort({ createdAt: -1 })
      .select('moduleNumber moduleTitle totalQuestions correctCount score accuracy durationSeconds createdAt')
      .lean()
  ]);

  const { modules } = buildModulesList(ordered.length, attempts);
  const progress = computeProgressMetrics(ordered.length, modules, attempts);

  return {
    section: 'General Knowledge',
    moduleSize: MODULE_SIZE,
    progress,
    modules
  };
}

async function getGKModuleQuestions(requestedModule = 1) {
  const ordered = await getOrderedGKQuestions();
  const totalAvailable = ordered.length;
  if (totalAvailable === 0) {
    return {
      section: 'General Knowledge',
      moduleNumber: 1,
      totalModules: 0,
      totalAvailable: 0,
      rangeStart: 0,
      rangeEnd: 0,
      questions: []
    };
  }

  const totalModules = Math.ceil(totalAvailable / MODULE_SIZE);
  const moduleNumber = Math.min(Math.max(1, parseInt(requestedModule, 10) || 1), totalModules);
  const startIndex = (moduleNumber - 1) * MODULE_SIZE;
  const slice = ordered.slice(startIndex, startIndex + MODULE_SIZE);

  // Strip answer key & explanation before sending to the candidate.
  const questions = slice.map(q => ({
    _id: q._id,
    questionText: q.questionText,
    options: (q.options || []).map(o => ({ key: o.key, text: o.text })),
    difficulty: q.difficulty,
    category: q.category ? { _id: q.category._id, name: q.category.name } : null,
    subcategory: q.subcategory ? { _id: q.subcategory._id, name: q.subcategory.name } : null
  }));

  return {
    section: 'General Knowledge',
    moduleNumber,
    moduleTitle: `Module ${moduleNumber}`,
    totalModules,
    totalAvailable,
    rangeStart: startIndex + 1,
    rangeEnd: startIndex + questions.length,
    questions
  };
}

async function gradeAndSaveGKAttempt({ userId, moduleNumber = 1, answers, durationSeconds = 0 }) {
  const { parent, allIds } = await resolveSectionCategoryIds(GK_SLUG);
  if (!parent || allIds.length === 0) {
    const err = new Error('General Knowledge category is not configured.');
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

  const [docs, totalGKCount, previousModuleAttempt] = await Promise.all([
    Question.find({
      _id: { $in: ordered.map(a => a.questionId) },
      ...buildSectionQuestionFilter(allIds)
    })
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .lean(),
    Question.countDocuments(buildSectionQuestionFilter(allIds)),
    PracticeAttempt.findOne({ user: userId, section: GK_SLUG, moduleNumber })
      .sort({ createdAt: -1 })
      .select('score accuracy correctCount createdAt')
      .lean()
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
      categoryName: q.category?.name || 'General Knowledge',
      subcategoryName: q.subcategory?.name || ''
    });
  }

  if (results.length === 0) {
    const err = new Error('No valid published General Knowledge questions were found for this submission.');
    err.status = 400;
    throw err;
  }

  const totalQuestions = results.length;
  const wrongCount = answeredCount - correctCount;
  const unansweredCount = totalQuestions - answeredCount;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const totalModules = totalGKCount === 0 ? 1 : Math.ceil(totalGKCount / MODULE_SIZE);

  const attempt = await PracticeAttempt.create({
    user: userId,
    section: GK_SLUG,
    sectionLabel: 'General Knowledge',
    moduleNumber,
    moduleTitle: `Module ${moduleNumber}`,
    totalQuestions,
    answeredCount,
    correctCount,
    score,
    accuracy,
    durationSeconds,
    items: attemptItems
  });

  return {
    attemptId: attempt._id,
    moduleNumber,
    moduleTitle: `Module ${moduleNumber}`,
    totalModules,
    nextModule: moduleNumber < totalModules ? moduleNumber + 1 : null,
    comparison: previousModuleAttempt
      ? {
          previousScore: previousModuleAttempt.score,
          previousAccuracy: previousModuleAttempt.accuracy,
          scoreDelta: score - previousModuleAttempt.score
        }
      : null,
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

async function getAllSectionCounts() {
  const counts = { verbal: 0, nonverbal: 0, academic: 0, gk: 0 };
  const entries = await Promise.all(
    Object.entries(SLUG_TO_SECTION).map(async ([slug, key]) => {
      const { allIds } = await resolveSectionCategoryIds(slug);
      if (!allIds.length) return [key, 0];
      const count = await Question.countDocuments(buildSectionQuestionFilter(allIds));
      return [key, count];
    })
  );
  for (const [key, count] of entries) counts[key] = count;
  return counts;
}

async function getCandidateSummary(userId) {
  const [questionCounts, attempts] = await Promise.all([
    getAllSectionCounts(),
    PracticeAttempt.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .select('sectionLabel moduleNumber moduleTitle score accuracy createdAt totalQuestions correctCount durationSeconds')
      .lean()
  ]);

  const gkAttempts = attempts.filter(a => !a.sectionLabel || a.sectionLabel === 'General Knowledge');
  const { modules } = buildModulesList(questionCounts.gk, gkAttempts);
  const gkProgress = computeProgressMetrics(questionCounts.gk, modules, gkAttempts);

  return {
    testsCompleted: gkProgress.testsCompleted,
    averageScore: gkProgress.averageScore,
    bestScore: gkProgress.bestScore,
    latestScore: gkProgress.latestScore,
    latestDelta: gkProgress.latestDelta,
    accuracy: gkProgress.accuracy,
    streakDays: computeStreakDays(attempts),
    questionCounts,
    gkProgress: {
      totalModules: gkProgress.totalModules,
      completedModules: gkProgress.completedModules,
      totalQuestions: gkProgress.totalQuestions,
      masteredQuestions: gkProgress.masteredQuestions,
      progressPercent: gkProgress.progressPercent,
      nextModule: gkProgress.nextModule,
      modules
    },
    recent: attempts.slice(0, 20).map(item => ({
      id: item._id,
      section: item.sectionLabel,
      moduleNumber: item.moduleNumber || 1,
      moduleTitle: item.moduleTitle || `Module ${item.moduleNumber || 1}`,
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
  MODULE_SIZE,
  getGKModulesOverview,
  getGKModuleQuestions,
  gradeAndSaveGKAttempt,
  getCandidateSummary
};
