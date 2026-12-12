const bcrypt = require('bcryptjs');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const { issueOtp, verifyOtp } = require('../services/otp.service');
const { verifyGoogleCredential } = require('../services/google.service');
const {
  REFRESH_COOKIE, sha256, makeAccessToken, setRefreshCookie, clearRefreshCookie,
  createRefreshToken, rotateRefreshToken, revokeAllForUser
} = require('../services/token.service');
const audit = require('../../../shared/utils/audit');

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    avatarUrl: user.avatarUrl || null
  };
}

// Compared against when the email is unknown, so response time does not reveal whether an account exists.
let dummyHash;
async function burnPasswordCheck(password) {
  if (!dummyHash) dummyHash = await bcrypt.hash('cadetx-dummy-password', 12);
  await bcrypt.compare(password, dummyHash);
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    let user = await User.findOne({ email });

    if (user?.isEmailVerified) {
      return res.status(409).json({ message: 'An account with this email already exists. Please log in.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    if (user) {
      user.name = name;
      user.passwordHash = passwordHash;
      await user.save();
    } else {
      user = await User.create({ name, email, passwordHash });
    }

    await issueOtp(email, 'register');
    await audit(req, 'auth.register', user._id);
    return res.status(201).json({ message: 'Account created. Enter the OTP sent to your email to verify your account.' });
  } catch (error) {
    next(error);
  }
}

async function verifyOtpController(req, res, next) {
  try {
    const { email, otp, purpose } = req.body;

    if (purpose === 'register') {
      await verifyOtp(email, 'register', otp);
      const user = await User.findOne({ email });
      if (!user) return res.status(404).json({ message: 'Account not found. Please register first.' });
      user.isEmailVerified = true;
      await user.save();
      const refresh = await createRefreshToken(user, req);
      const accessToken = makeAccessToken(user, refresh.familyId);
      setRefreshCookie(res, refresh.token);
      await audit(req, 'auth.email_verified', user._id);
      return res.json({ message: 'Email verified successfully.', accessToken, user: publicUser(user) });
    }

    // Password reset: only CHECK the code here. It is consumed by /reset-password,
    // which receives the same code together with the new password.
    await verifyOtp(email, 'reset', otp, { consume: false });
    return res.json({ message: 'Code verified. Continue to reset your password.' });
  } catch (error) {
    next(error);
  }
}

async function resendOtp(req, res, next) {
  try {
    const { email, purpose } = req.body;
    const user = await User.findOne({ email });
    if (purpose === 'register' && (!user || user.isEmailVerified)) {
      return res.json({ message: 'If the account needs verification, a code will be sent.' });
    }
    if (purpose === 'reset' && (!user || !user.isEmailVerified)) {
      return res.status(404).json({
        code: 'ACCOUNT_NOT_FOUND',
        message: 'No account exists with this email address. Please create an account.'
      });
    }
    if (purpose === 'reset' && !user.isActive) {
      return res.status(403).json({ message: 'This account is disabled. Contact the administrator.' });
    }
    await issueOtp(email, purpose);
    return res.json({ message: 'A new code has been sent if the account is eligible.' });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user) {
      await burnPasswordCheck(password);
      await audit(req, 'auth.login_failed', null);
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      return res.status(423).json({ message: 'Too many failed attempts. Try again later.' });
    }

    // Account created with "Continue with Google" and no password set yet.
    if (!user.passwordHash) {
      await burnPasswordCheck(password);
      return res.status(401).json({
        code: 'USE_GOOGLE_SIGNIN',
        message: 'This account uses Google sign-in. Continue with Google, or use "Forgot password?" to set a password.'
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      user.failedLoginCount += 1;
      if (user.failedLoginCount >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
        user.failedLoginCount = 0;
      }
      await user.save();
      await audit(req, 'auth.login_failed', user._id);
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isEmailVerified) {
      // A cooldown/limit error while re-sending must not hide the real reason for the 403.
      try { await issueOtp(email, 'register'); } catch (_) { /* ignore */ }
      return res.status(403).json({ code: 'EMAIL_NOT_VERIFIED', message: 'Please verify your email. A verification code has been requested.' });
    }
    if (!user.isActive) return res.status(403).json({ message: 'This account is disabled.' });

    user.failedLoginCount = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const refresh = await createRefreshToken(user, req);
    const accessToken = makeAccessToken(user, refresh.familyId);
    setRefreshCookie(res, refresh.token);
    await audit(req, 'auth.login', user._id);
    return res.json({ message: 'Login successful.', accessToken, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

// "Continue with Google": verify Google's ID token, then find, link or create the user and
// issue the normal CadetX session (same tokens and cookie as a password login).
async function googleLogin(req, res, next) {
  try {
    const { googleId, email, name, picture } = await verifyGoogleCredential(req.body.credential);

    let user = await User.findOne({ googleId }).select('+passwordHash');
    let event = 'auth.google_login';

    if (!user) {
      user = await User.findOne({ email }).select('+passwordHash');
      if (user?.googleId) {
        // The email belongs to a different Google account than the one linked.
        return res.status(409).json({ message: 'This email is linked to a different Google account.' });
      }
      if (user) {
        // Link Google to the existing email account. Google has proven the email is theirs.
        if (!user.isEmailVerified) {
          // The password on an unverified account was never confirmed by the email owner
          // (anyone could have registered this email), so it must not keep working.
          user.passwordHash = null;
          user.isEmailVerified = true;
        }
        user.googleId = googleId;
        event = 'auth.google_linked';
      } else {
        user = new User({ name, email, googleId, isEmailVerified: true });
        event = 'auth.google_register';
      }
    }

    if (!user.isActive) return res.status(403).json({ message: 'This account is disabled.' });

    if (picture) user.avatarUrl = picture; // keep the profile photo in sync with the Google account
    user.failedLoginCount = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const refreshToken = await createRefreshToken(user, req);
    const accessToken = makeAccessToken(user, refreshToken.familyId);
    setRefreshCookie(res, refreshToken.token);
    await audit(req, event, user._id);
    return res.json({ message: 'Signed in with Google.', accessToken, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

async function refresh(req, res, next) {
  try {
    const result = await rotateRefreshToken(req.cookies[REFRESH_COOKIE], req);
    setRefreshCookie(res, result.token);
    return res.json({ accessToken: result.accessToken, user: publicUser(result.user) });
  } catch (error) {
    if (error.status === 401 && error.code !== 'SESSION_RETRY') {
      clearRefreshCookie(res);
    }
    next(error);
  }
}

// Logout only needs the refresh cookie, so it still works after the 15-minute access token has expired.
async function logout(req, res, next) {
  try {
    const raw = req.cookies[REFRESH_COOKIE];
    let userId = null;
    if (raw) {
      const record = await RefreshToken.findOneAndUpdate(
        { tokenHash: sha256(raw), revokedAt: null },
        { revokedAt: new Date() }
      );
      userId = record?.userId || null;
    }
    clearRefreshCookie(res);
    if (userId) await audit(req, 'auth.logout', userId);
    return res.json({ message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // No verified account for this email: tell the user clearly and do NOT send an OTP.
    if (!user || !user.isEmailVerified) {
      return res.status(404).json({
        code: 'ACCOUNT_NOT_FOUND',
        message: 'No account exists with this email address. Please create an account.'
      });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'This account is disabled. Contact the administrator.' });
    }

    await issueOtp(email, 'reset');
    return res.json({ message: 'A reset code has been sent to your email.' });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, otp, newPassword } = req.body;
    await verifyOtp(email, 'reset', otp);
    const user = await User.findOne({ email });
    if (!user || !user.isActive) return res.json({ message: 'If the account exists, the password reset request has been processed.' });

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.failedLoginCount = 0;
    user.lockUntil = null;
    await user.save();
    await revokeAllForUser(user._id);
    await audit(req, 'auth.password_reset', user._id);
    return res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    next(error);
  }
}

async function me(req, res) {
  return res.json({ user: publicUser(req.user) });
}

module.exports = {
  register, verifyOtpController, resendOtp, login, googleLogin, refresh, logout, forgotPassword, resetPassword, me
};
