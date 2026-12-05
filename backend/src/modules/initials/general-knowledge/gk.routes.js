const express = require('express');
const { requireAuth } = require('../../../shared/middleware/auth');
const validate = require('../../../shared/middleware/validate');
const { submitGKSchema } = require('./gk.schemas');
const { getGKModules, startGKPractice, submitGKPractice } = require('./gk.controller');

const router = express.Router();

router.get('/modules', requireAuth, getGKModules);
router.get('/practice', requireAuth, startGKPractice);
router.post('/submit', requireAuth, validate(submitGKSchema), submitGKPractice);

module.exports = router;
