// MCQ module: categories, PDF upload + extraction, MCQ review/approval, question bank.
// Mounted at /api, so the URLs stay: /api/categories, /api/admin/pdf, /api/admin/mcqs, /api/admin/questions.
const express = require('express');

const router = express.Router();

router.use('/categories', require('./categories/category.routes'));
router.use('/admin/pdf', require('./pdf/pdf.routes'));
router.use('/admin/mcqs', require('./review/review.routes'));
router.use('/admin/questions', require('./questions/question.routes'));

module.exports = router;
