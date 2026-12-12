const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../../../shared/middleware/validate');
const { requireAuth } = require('../../../shared/middleware/auth');
const schemas = require('../validators/auth.schemas');
const controller = require('../controllers/auth.controller');

const router = express.Router();

// Brute-force protection for the endpoints that can be abused. /refresh, /logout and /me are not limited
// because the client calls them automatically on every page load.
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again in a few minutes.' }
});

router.post('/register', sensitiveLimiter, validate(schemas.registerSchema), controller.register);
router.post('/verify-otp', sensitiveLimiter, validate(schemas.verifyOtpSchema), controller.verifyOtpController);
router.post('/resend-otp', sensitiveLimiter, validate(schemas.resendOtpSchema), controller.resendOtp);
router.post('/login', sensitiveLimiter, validate(schemas.loginSchema), controller.login);
router.post('/google', sensitiveLimiter, validate(schemas.googleSchema), controller.googleLogin);
router.post('/forgot-password', sensitiveLimiter, validate(schemas.forgotSchema), controller.forgotPassword);
router.post('/reset-password', sensitiveLimiter, validate(schemas.resetPasswordSchema), controller.resetPassword);

router.post('/refresh', controller.refresh);
router.post('/logout', controller.logout);
router.get('/me', requireAuth, controller.me);

module.exports = router;
