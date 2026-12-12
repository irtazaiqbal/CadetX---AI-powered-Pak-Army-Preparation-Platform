const express = require('express');
const { requireAuth } = require('../../../shared/middleware/auth');
const requireEligible = require('../../../shared/middleware/requireEligible');
const validate = require('../../../shared/middleware/validate');
const { submitAcademicSchema } = require('../validators/practice.schemas');
const { startVerbalPractice, submitVerbalPractice } = require('../controllers/verbal.controller');

const router = express.Router();

// Practice is only for candidates whose latest Eligibility Check says "Eligible".
router.get('/practice', requireAuth, requireEligible, startVerbalPractice);
router.post('/submit', requireAuth, requireEligible, validate(submitAcademicSchema), submitVerbalPractice);

module.exports = router;
