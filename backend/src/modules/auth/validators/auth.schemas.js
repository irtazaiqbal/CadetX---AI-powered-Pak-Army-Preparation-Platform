const { z } = require('zod');

const email = z.string().trim().email().max(254).transform(v => v.toLowerCase());
const password = z.string().min(8).max(72).regex(/[A-Za-z]/, 'Password must contain a letter.')
  .regex(/[0-9]/, 'Password must contain a number.');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  password
});

const verifyOtpSchema = z.object({
  email,
  otp: z.string().regex(/^\d{6}$/, 'OTP must be exactly six digits.'),
  purpose: z.enum(['register', 'reset']).default('register')
});

const resendOtpSchema = z.object({
  email,
  purpose: z.enum(['register', 'reset']).default('register')
});

const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72)
});

// The ID token string returned by the Google Identity Services button.
const googleSchema = z.object({
  credential: z.string().min(20).max(4096)
});

const forgotSchema = z.object({ email });
const resetPasswordSchema = z.object({
  email,
  otp: z.string().regex(/^\d{6}$/),
  newPassword: password
});

module.exports = {
  registerSchema, verifyOtpSchema, resendOtpSchema, loginSchema, googleSchema,
  forgotSchema, resetPasswordSchema
};
