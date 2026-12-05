const AuditLog = require('../models/AuditLog');

async function audit(req, event, userId = null, meta = {}) {
  try {
    await AuditLog.create({
      userId,
      event,
      ip: req.ip,
      userAgent: req.get('user-agent') || '',
      meta
    });
  } catch (error) {
    console.error('Audit log failed:', error.message);
  }
}

module.exports = audit;
