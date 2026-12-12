const express = require('express');
const { getCategories, createCategory } = require('../controllers/category.controller');
const { requireAuth, requireRole } = require('../../../shared/middleware/auth');

const router = express.Router();

router.get('/', requireAuth, getCategories);
router.post('/', requireAuth, requireRole('admin'), createCategory);

module.exports = router;
