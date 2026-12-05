const jwt = require('jsonwebtoken');
const User = require('../../modules/auth/models/User');
const { verifyActiveSession } = require('../../modules/auth/services/token.service');

async function requireAuth(req, res, next) {
  try {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Access token required.', code: 'SESSION_EXPIRED' });

    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
      issuer: 'cadetx-api',
      audience: 'cadetx-client'
    });

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive || !user.isEmailVerified) {
      return res.status(401).json({ message: 'Account unavailable. Please log in again.', code: 'SESSION_EXPIRED' });
    }

    const activeSession = await verifyActiveSession(user._id, payload.sid);
    if (!activeSession) {
      return res.status(401).json({ message: 'Your session has expired. Please sign in again.', code: 'SESSION_EXPIRED' });
    }

    req.user = user;
    req.sessionId = payload.sid || null;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired access token.', code: 'SESSION_EXPIRED' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to access this resource.' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
