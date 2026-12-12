const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  // null for accounts created with "Continue with Google" until the user sets a password (Forgot password).
  passwordHash: { type: String, default: null, select: false },
  // Google account id ("sub" claim of the verified ID token). Sparse: only Google-linked users have one.
  googleId: { type: String, unique: true, sparse: true, default: undefined },
  // Profile photo URL from the Google account (refreshed on every Google sign-in). null = show initials.
  avatarUrl: { type: String, default: null, maxlength: 500 },
  role: { type: String, enum: ['candidate', 'admin', 'reviewer'], default: 'candidate' },
  isEmailVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  failedLoginCount: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  lastLoginAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
