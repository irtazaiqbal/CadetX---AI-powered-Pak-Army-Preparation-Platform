const express = require('express');
const { requireAuth } = require('../../../shared/middleware/auth');
const validate = require('../../../shared/middleware/validate');
const { evaluateEligibilitySchema } = require('../validators/eligibility.schemas');
const { evaluateAndSave, getLatestAssessment, getAssessmentHistory } = require('../controllers/eligibility.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/latest', getLatestAssessment);
router.get('/history', getAssessmentHistory);
router.post('/evaluate', validate(evaluateEligibilitySchema), evaluateAndSave);

module.exports = router;
