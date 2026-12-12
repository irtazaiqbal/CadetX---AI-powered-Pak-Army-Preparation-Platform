const User = require('../../auth/models/User');
const AuditLog = require('../../../shared/models/AuditLog');
const { revokeAllForUser } = require('../../auth/services/token.service');
const audit = require('../../../shared/utils/audit');

async function listUsers(req, res, next) {
  try {
    const users = await User.find()
      .sort({ createdAt: -1 })
      .select('name email role isEmailVerified isActive createdAt lastLoginAt avatarUrl');

    res.json({ users });
  } catch (error) {
    next(error);
  }
}

async function updateRole(req, res, next) {
  try {
    const { role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (user._id.equals(req.user._id) && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin role.' });
    }

    const previousRole = user.role;
    user.role = role;
    await user.save();

    await audit(req, 'admin.role_changed', req.user._id, {
      targetUserId: user._id.toString(),
      previousRole,
      role
    });

    res.json({
      message: 'User role updated.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    next(error);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (user._id.equals(req.user._id) && req.body.isActive === false) {
      return res.status(400).json({ message: 'You cannot disable your own account.' });
    }

    user.isActive = req.body.isActive;
    await user.save();

    // A disabled account must not be able to keep refreshing its session.
    if (!user.isActive) await revokeAllForUser(user._id);

    await audit(req, 'admin.account_status_changed', req.user._id, {
      targetUserId: user._id.toString(),
      isActive: user.isActive
    });

    res.json({
      message: 'Account status updated.',
      user: { id: user._id, name: user.name, email: user.email, isActive: user.isActive }
    });
  } catch (error) {
    next(error);
  }
}

async function listAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('userId', 'name email');

    res.json({ logs });
  } catch (error) {
    next(error);
  }
}

module.exports = { listUsers, updateRole, updateUserStatus, listAuditLogs };
