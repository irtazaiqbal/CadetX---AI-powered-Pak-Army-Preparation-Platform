// MCQ module: categories, PDF upload + extraction, MCQ review/approval, question bank.
// Mounted at /api, so the URLs stay: /api/categories, /api/admin/pdf, /api/admin/mcqs, /api/admin/questions.
const express = require('express');

const router = express.Router();

router.use('/categories', require('./routes/category.routes'));
router.use('/admin/pdf', require('./routes/pdf.routes'));
router.use('/admin/mcqs', require('./routes/review.routes'));
router.use('/admin/questions', require('./routes/question.routes'));

module.exports = router;
