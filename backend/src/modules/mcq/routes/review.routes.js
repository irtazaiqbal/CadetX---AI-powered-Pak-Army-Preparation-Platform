const express = require('express');
const validate = require('../../../shared/middleware/validate');
const validateObjectId = require('../../../shared/middleware/objectId');
const { requireAuth, requireRole } = require('../../../shared/middleware/auth');
const schemas = require('../validators/review.schemas');
const controller = require('../controllers/review.controller');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/pending', controller.getPendingMCQs);
router.get('/stats', controller.getStats);
router.post('/approve-all', validate(schemas.approveAllSchema), controller.approveAllMCQs);
router.put('/:id', validateObjectId(), validate(schemas.updateMcqSchema), controller.updateMCQ);
router.post('/:id/approve', validateObjectId(), controller.approveMCQ);
router.post('/:id/reject', validateObjectId(), validate(schemas.rejectSchema), controller.rejectMCQ);

module.exports = router;
