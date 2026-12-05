const {
  getGKModulesOverview,
  getGKModuleQuestions,
  gradeAndSaveGKAttempt,
  getCandidateSummary
} = require('./gk.service');

async function getGKModules(req, res, next) {
  try {
    const overview = await getGKModulesOverview(req.user._id);
    res.json(overview);
  } catch (error) {
    next(error);
  }
}

async function startGKPractice(req, res, next) {
  try {
    const moduleNumber = req.query.module || 1;
    const data = await getGKModuleQuestions(moduleNumber);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function submitGKPractice(req, res, next) {
  try {
    const { moduleNumber, answers, durationSeconds } = req.body;
    const outcome = await gradeAndSaveGKAttempt({
      userId: req.user._id,
      moduleNumber,
      answers,
      durationSeconds
    });
    res.status(201).json(outcome);
  } catch (error) {
    next(error);
  }
}

async function getInitialsSummary(req, res, next) {
  try {
    const summary = await getCandidateSummary(req.user._id);
    res.json(summary);
  } catch (error) {
    next(error);
  }
}

module.exports = { getGKModules, startGKPractice, submitGKPractice, getInitialsSummary };
