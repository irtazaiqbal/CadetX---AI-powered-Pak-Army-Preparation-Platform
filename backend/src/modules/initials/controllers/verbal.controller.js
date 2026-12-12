const { getNextSectionBatch, gradeAndSaveSectionAttempt } = require('../services/practice.service');

async function startVerbalPractice(req, res, next) {
  try {
    const data = await getNextSectionBatch(req.user._id, 'verbal');
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function submitVerbalPractice(req, res, next) {
  try {
    const { answers, durationSeconds } = req.body;
    const outcome = await gradeAndSaveSectionAttempt({
      userId: req.user._id,
      sectionKey: 'verbal',
      answers,
      durationSeconds
    });
    res.status(201).json(outcome);
  } catch (error) {
    next(error);
  }
}

module.exports = { startVerbalPractice, submitVerbalPractice };
