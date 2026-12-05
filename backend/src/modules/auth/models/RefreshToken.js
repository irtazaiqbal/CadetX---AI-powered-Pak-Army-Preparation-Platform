const mongoose = require('mongoose');

const refreshTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  familyId: { type: String, required: true, index: true },
  bootId: { type: String, required: true, index: true },
  lastActivityAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: { type: Date, default: null },
  replacedBy: { type: String, default: null },
  userAgent: { type: String, default: '' },
  ip: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('RefreshToken', refreshTokenSchema);
