const express = require('express');
const { getQuestions, deleteQuestion } = require('../controllers/question.controller');
const { requireAuth, requireRole } = require('../../../shared/middleware/auth');
const validateObjectId = require('../../../shared/middleware/objectId');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', getQuestions);
router.delete('/:id', validateObjectId(), deleteQuestion);

module.exports = router;
