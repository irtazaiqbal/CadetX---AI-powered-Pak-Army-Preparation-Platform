// Initial Test preparation modules (Academic, Verbal Intelligence, summary, AI fitness plan).
// Mounted at /api/initials.
const express = require('express');
const { requireAuth } = require('../../shared/middleware/auth');
const { getInitialsSummary } = require('./controllers/academic.controller');

const router = express.Router();

router.get('/summary', requireAuth, getInitialsSummary);
router.use('/academic', require('./routes/academic.routes'));
router.use('/verbal', require('./routes/verbal.routes'));
router.use('/fitness', require('./routes/fitness.routes')); // AI personalised fitness plan

module.exports = router;
