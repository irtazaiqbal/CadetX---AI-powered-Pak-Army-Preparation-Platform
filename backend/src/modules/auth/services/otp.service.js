const crypto = require('crypto');
const Otp = require('../models/Otp');
const { sendOtpEmail } = require('./mail.service');
const HttpError = require('../../../shared/utils/httpError');

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 60 * 1000;
const MAX_SENDS_PER_HOUR = 5;

function hashOtp(email, code) {
  return crypto.createHmac('sha256', process.env.OTP_SECRET)
    .update(`${email.toLowerCase()}:${code}`).digest('hex');
}

async function issueOtp(emailInput, purpose) {
  const email = emailInput.toLowerCase().trim();
  const now = new Date();
  const existing = await Otp.findOne({ email, purpose });

  if (existing && now - existing.lastSentAt < COOLDOWN_MS) {
    const wait = Math.ceil((COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    throw new HttpError(429, `Please wait ${wait} seconds before requesting another code.`);
  }

  let sendCount = 1;
  if (existing && now - existing.lastSentAt < 60 * 60 * 1000) {
    sendCount = existing.sendCount + 1;
    if (sendCount > MAX_SENDS_PER_HOUR) {
      throw new HttpError(429, 'Too many codes requested. Try again later.');
    }
  }

  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  await Otp.findOneAndUpdate(
    { email, purpose },
    {
      email, purpose, codeHash: hashOtp(email, code), attempts: 0,
      sendCount, lastSentAt: now, expiresAt: new Date(now.getTime() + OTP_TTL_MS)
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  try {
    await sendOtpEmail(email, code, purpose);
  } catch (error) {
    console.error('Could not send OTP email:', error.message);
    await Otp.deleteOne({ email, purpose });
    throw new HttpError(502, 'Could not send the email. Check your SMTP settings and try again.');
  }
}

/**
 * Checks a code. By default the code is consumed (single use).
 * Pass { consume: false } to only check it, e.g. the "verify code" step of a password reset,
 * where the same code is submitted again together with the new password.
 */
async function verifyOtp(emailInput, purpose, codeInput, { consume = true } = {}) {
  const email = emailInput.toLowerCase().trim();
  const record = await Otp.findOne({ email, purpose });

  if (!record || record.expiresAt <= new Date()) {
    if (record) await record.deleteOne();
    throw new HttpError(400, 'The code is invalid or expired.');
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await record.deleteOne();
    throw new HttpError(429, 'Too many attempts. Request a new code.');
  }

  const actual = Buffer.from(hashOtp(email, codeInput));
  const expected = Buffer.from(record.codeHash);
  const valid = actual.length === expected.length && crypto.timingSafeEqual(actual, expected);

  if (!valid) {
    record.attempts += 1;
    if (record.attempts >= MAX_ATTEMPTS) await record.deleteOne();
    else await record.save();
    throw new HttpError(400, `Invalid code. ${Math.max(0, MAX_ATTEMPTS - record.attempts)} attempt(s) remaining.`);
  }

  if (consume) await record.deleteOne();
  return true;
}

module.exports = { issueOtp, verifyOtp };
