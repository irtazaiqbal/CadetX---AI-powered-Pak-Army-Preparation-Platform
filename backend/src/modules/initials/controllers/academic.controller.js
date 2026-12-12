const {
  getNextAcademicBatch,
  gradeAndSaveAcademicAttempt,
  getCandidateSummary
} = require('../services/academic.service');

async function startAcademicPractice(req, res, next) {
  try {
    const data = await getNextAcademicBatch(req.user._id);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function submitAcademicPractice(req, res, next) {
  try {
    const { answers, durationSeconds } = req.body;
    const outcome = await gradeAndSaveAcademicAttempt({
      userId: req.user._id,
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

module.exports = { startAcademicPractice, submitAcademicPractice, getInitialsSummary };
