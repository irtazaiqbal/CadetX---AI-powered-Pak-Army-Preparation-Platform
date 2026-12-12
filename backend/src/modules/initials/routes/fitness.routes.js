const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireAuth } = require('../../../shared/middleware/auth');
const requireEligible = require('../../../shared/middleware/requireEligible');
const validate = require('../../../shared/middleware/validate');
const { generatePlanSchema } = require('../validators/fitness.schemas');
const { getFitnessPlan, createFitnessPlan } = require('../controllers/fitness.controller');

const router = express.Router();

// AI calls are slow and the free tier is rate-limited: at most 5 generation requests per 10 minutes per IP.
const generateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many plan requests. Please wait a few minutes and try again.' }
});

// Part of Initials, so it follows the same eligibility lock as the practice modules.
router.use(requireAuth, requireEligible);
router.get('/plan', getFitnessPlan);
router.post('/plan', generateLimiter, validate(generatePlanSchema), createFitnessPlan);

module.exports = router;
