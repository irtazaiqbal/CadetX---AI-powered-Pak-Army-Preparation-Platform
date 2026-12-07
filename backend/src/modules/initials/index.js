// Initial Test preparation modules (Academic, Verbal Intelligence, summary, and future categories).
// Mounted at /api/initials.
const express = require('express');
const { requireAuth } = require('../../shared/middleware/auth');
const { getInitialsSummary } = require('./academic/academic.controller');

const router = express.Router();

router.get('/summary', requireAuth, getInitialsSummary);
router.use('/academic', require('./academic/academic.routes'));
router.use('/verbal', require('./verbal/verbal.routes'));

module.exports = router;
