// Initial Test preparation modules (General Knowledge practice, summary, and future sections).
// Mounted at /api/initials.
const express = require('express');
const { requireAuth } = require('../../shared/middleware/auth');
const { getInitialsSummary } = require('./general-knowledge/gk.controller');

const router = express.Router();

router.get('/summary', requireAuth, getInitialsSummary);
router.use('/gk', require('./general-knowledge/gk.routes'));

module.exports = router;
