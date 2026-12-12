const express = require('express');
const validate = require('../../../shared/middleware/validate');
const validateObjectId = require('../../../shared/middleware/objectId');
const { requireAuth, requireRole } = require('../../../shared/middleware/auth');
const schemas = require('../validators/admin.schemas');
const controller = require('../controllers/admin.controller');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/users', controller.listUsers);
router.patch('/users/:id/role', validateObjectId(), validate(schemas.updateRoleSchema), controller.updateRole);
router.patch('/users/:id/status', validateObjectId(), validate(schemas.updateStatusSchema), controller.updateUserStatus);
router.get('/audit-logs', controller.listAuditLogs);

module.exports = router;
