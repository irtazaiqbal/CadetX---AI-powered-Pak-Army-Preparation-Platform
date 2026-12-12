const FitnessPlan = require('../models/FitnessPlan');
const EligibilityAssessment = require('../../eligibility/models/EligibilityAssessment');
const { computeReadiness } = require('../services/fitnessReadiness.service');
const { generateFitnessPlan } = require('../services/fitnessPlan.service');
const { isConfigured } = require('../../../shared/services/openrouter');
const audit = require('../../../shared/utils/audit');

const DAILY_LIMIT = Number(process.env.FITNESS_PLAN_DAILY_LIMIT || 5);

async function plansToday(userId) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  return FitnessPlan.countDocuments({ user: userId, createdAt: { $gte: startOfDay } });
}

// GET /api/initials/fitness/plan: latest saved plan + form defaults from the Eligibility Check.
async function getFitnessPlan(req, res, next) {
  try {
    const [latest, assessment, usedToday] = await Promise.all([
      FitnessPlan.findOne({ user: req.user._id }).sort({ createdAt: -1 }).lean(),
      EligibilityAssessment.findOne({ user: req.user._id }).sort({ createdAt: -1 })
        .select('gender heightCm weightKg computed.ageYears').lean(),
      plansToday(req.user._id)
    ]);

    return res.json({
      latest,
      defaults: assessment ? {
        age: assessment.computed?.ageYears ?? null,
        gender: assessment.gender === 'Female' ? 'Female' : 'Male',
        heightCm: assessment.heightCm,
        weightKg: assessment.weightKg
      } : null,
      configured: isConfigured(),
      remainingToday: Math.max(0, DAILY_LIMIT - usedToday),
      dailyLimit: DAILY_LIMIT
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/initials/fitness/plan: rule-based readiness + AI plan, saved for the user.
async function createFitnessPlan(req, res, next) {
  try {
    const input = req.body;

    // Health screening: do not generate a training plan when a serious warning sign is reported.
    if (input.medicalFlag) {
      return res.status(422).json({
        code: 'MEDICAL_CLEARANCE_REQUIRED',
        message: 'Because you reported a heart condition, chest pain, dizziness or fainting, please get clearance from a doctor before starting a training plan.'
      });
    }

    if ((await plansToday(req.user._id)) >= DAILY_LIMIT) {
      return res.status(429).json({
        code: 'DAILY_LIMIT',
        message: `You can create up to ${DAILY_LIMIT} plans a day. Please try again tomorrow.`
      });
    }

    const readiness = computeReadiness(input);
    const { plan, model } = await generateFitnessPlan(input, readiness);

    const saved = await FitnessPlan.create({ user: req.user._id, inputs: input, readiness, plan, aiModel: model });
    await audit(req, 'FITNESS_PLAN_GENERATED', req.user._id, { model, weeks: input.weeksUntilTest });

    return res.status(201).json({ plan: saved.toObject(), remainingToday: Math.max(0, DAILY_LIMIT - (await plansToday(req.user._id))) });
  } catch (error) {
    next(error);
  }
}

module.exports = { getFitnessPlan, createFitnessPlan };
