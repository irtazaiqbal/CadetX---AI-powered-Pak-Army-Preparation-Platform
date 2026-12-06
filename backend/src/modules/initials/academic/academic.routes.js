const express = require('express');
const { requireAuth } = require('../../../shared/middleware/auth');
const validate = require('../../../shared/middleware/validate');
const { submitAcademicSchema } = require('./academic.schemas');
const { startAcademicPractice, submitAcademicPractice } = require('./academic.controller');

const router = express.Router();

router.get('/practice', requireAuth, startAcademicPractice);
router.post('/submit', requireAuth, validate(submitAcademicSchema), submitAcademicPractice);

module.exports = router;
