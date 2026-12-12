const EligibilityAssessment = require('../models/EligibilityAssessment');
const { evaluateEligibility } = require('../services/eligibility.rules');
const audit = require('../../../shared/utils/audit');

async function evaluateAndSave(req, res, next) {
  try {
    const computed = evaluateEligibility(req.body);

    const assessment = await EligibilityAssessment.create({
      user: req.user._id,
      ...req.body,
      computed
    });

    await audit(req, 'ELIGIBILITY_CHECKED', req.user._id, {
      overallStatus: computed.overallStatus
    });

    res.status(201).json(assessment);
  } catch (error) {
    next(error);
  }
}

async function getLatestAssessment(req, res, next) {
  try {
    const latest = await EligibilityAssessment.findOne({ user: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ assessment: latest || null });
  } catch (error) {
    next(error);
  }
}

async function getAssessmentHistory(req, res, next) {
  try {
    const history = await EligibilityAssessment.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    res.json(history);
  } catch (error) {
    next(error);
  }
}

module.exports = { evaluateAndSave, getLatestAssessment, getAssessmentHistory };
