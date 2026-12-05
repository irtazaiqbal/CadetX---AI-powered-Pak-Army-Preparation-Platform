const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/RefreshToken');
const User = require('../models/User');
const HttpError = require('../../../shared/utils/httpError');

const REFRESH_COOKIE = 'cadetx_refresh';
const SERVER_BOOT_ID = crypto.randomUUID();
const INVALIDATE_SESSIONS_ON_BOOT = String(process.env.INVALIDATE_SESSIONS_ON_BOOT || 'true') !== 'false';

const IDLE_MINUTES = Math.max(1, Number(process.env.SESSION_IDLE_MINUTES || 30));
const MAX_SESSION_HOURS = Math.max(1, Number(process.env.SESSION_MAX_HOURS || 8));
const IDLE_TTL_MS = IDLE_MINUTES * 60 * 1000;
const MAX_SESSION_TTL_MS = MAX_SESSION_HOURS * 60 * 60 * 1000;

// A just-rotated token may legitimately be sent again (two tabs, React StrictMode, network retry).
const REUSE_GRACE_MS = 15 * 1000;

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: String(process.env.COOKIE_SECURE || 'false') === 'true',
    sameSite: 'lax',
    path: '/api/auth'
  };
}

function makeAccessToken(user, sessionId) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
      ...(sessionId ? { sid: sessionId } : {})
    },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: '15m', issuer: 'cadetx-api', audience: 'cadetx-client' }
  );
}

// Session cookie (no maxAge) so closing the browser terminates the session.
function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, cookieOptions());
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
}

async function createRefreshToken(user, req, familyId = crypto.randomUUID(), expiresAt = new Date(Date.now() + MAX_SESSION_TTL_MS)) {
  const token = crypto.randomBytes(48).toString('hex');
  await RefreshToken.create({
    userId: user._id,
    tokenHash: sha256(token),
    familyId,
    bootId: SERVER_BOOT_ID,
    lastActivityAt: new Date(),
    expiresAt,
    userAgent: req.get('user-agent') || '',
    ip: req.ip
  });
  return { token, familyId };
}

async function rotateRefreshToken(rawToken, req) {
  if (!rawToken) throw new HttpError(401, 'Refresh session missing. Please log in again.', 'SESSION_MISSING');

  const record = await RefreshToken.findOne({ tokenHash: sha256(rawToken) });
  if (!record) throw new HttpError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');

  if (INVALIDATE_SESSIONS_ON_BOOT && record.bootId !== SERVER_BOOT_ID) {
    await RefreshToken.updateMany({ familyId: record.familyId, revokedAt: null }, { revokedAt: new Date() });
    throw new HttpError(401, 'Your session expired because the server restarted. Please sign in again.', 'SESSION_EXPIRED');
  }

  if (record.revokedAt) {
    // Recently rotated: treat as a harmless duplicate request, do not burn the whole session.
    if (record.replacedBy && Date.now() - record.revokedAt.getTime() < REUSE_GRACE_MS) {
      throw new HttpError(401, 'Session was just refreshed. Please retry.', 'SESSION_RETRY');
    }
    await RefreshToken.updateMany({ familyId: record.familyId, revokedAt: null }, { revokedAt: new Date() });
    throw new HttpError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');
  }

  if (record.expiresAt <= new Date()) {
    record.revokedAt = new Date();
    await record.save();
    throw new HttpError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');
  }

  const lastActivity = new Date(record.lastActivityAt || record.createdAt).getTime();
  if (Date.now() - lastActivity > IDLE_TTL_MS) {
    record.revokedAt = new Date();
    await record.save();
    throw new HttpError(401, 'Your session expired due to inactivity. Please sign in again.', 'SESSION_EXPIRED');
  }

  const user = await User.findById(record.userId);
  if (!user || !user.isActive || !user.isEmailVerified) {
    record.revokedAt = new Date();
    await record.save();
    throw new HttpError(401, 'Account unavailable. Please sign in again.', 'SESSION_EXPIRED');
  }

  // Atomically claim the old token so two parallel requests cannot both rotate it.
  const claimed = await RefreshToken.findOneAndUpdate(
    { _id: record._id, revokedAt: null },
    { revokedAt: new Date() }
  );
  if (!claimed) throw new HttpError(401, 'Session was just refreshed. Please retry.', 'SESSION_RETRY');

  const next = await createRefreshToken(user, req, record.familyId, record.expiresAt);
  await RefreshToken.updateOne({ _id: record._id }, { replacedBy: sha256(next.token) });

  return { user, token: next.token, accessToken: makeAccessToken(user, record.familyId) };
}

async function verifyActiveSession(userId, sessionId) {
  if (!sessionId) return true;

  const query = { userId, familyId: sessionId, revokedAt: null };
  if (INVALIDATE_SESSIONS_ON_BOOT) query.bootId = SERVER_BOOT_ID;

  const session = await RefreshToken.findOne(query).sort({ createdAt: -1 });
  if (!session || session.expiresAt <= new Date()) return false;

  const lastActivity = new Date(session.lastActivityAt || session.createdAt).getTime();
  if (Date.now() - lastActivity > IDLE_TTL_MS) {
    session.revokedAt = new Date();
    await session.save();
    return false;
  }

  // Refresh idle timestamp at most once per minute to avoid unnecessary DB writes.
  if (Date.now() - lastActivity > 60 * 1000) {
    await RefreshToken.updateOne({ _id: session._id }, { $set: { lastActivityAt: new Date() } });
  }
  return true;
}

async function revokeStaleBootTokens() {
  if (!INVALIDATE_SESSIONS_ON_BOOT) return 0;
  const result = await RefreshToken.updateMany(
    { bootId: { $ne: SERVER_BOOT_ID }, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
  return result.modifiedCount || 0;
}

async function revokeAllForUser(userId) {
  await RefreshToken.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
}

module.exports = {
  REFRESH_COOKIE,
  SERVER_BOOT_ID,
  IDLE_TTL_MS,
  sha256,
  makeAccessToken,
  setRefreshCookie,
  clearRefreshCookie,
  createRefreshToken,
  rotateRefreshToken,
  verifyActiveSession,
  revokeStaleBootTokens,
  revokeAllForUser
};
