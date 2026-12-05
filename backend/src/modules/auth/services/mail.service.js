const nodemailer = require('nodemailer');

async function sendOtpEmail(to, code, purpose) {
  const configured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

  if (!configured) {
    console.log(`\n[DEVELOPMENT ONLY] CadetX ${purpose} OTP for ${to}: ${code}\n`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: purpose === 'register' ? 'Your CadetX verification code' : 'Your CadetX password reset code',
    html: `<div style="font-family:Arial,sans-serif"><h2>CadetX</h2><p>Your verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:5px">${code}</p><p>This code expires in 10 minutes. If you did not request it, ignore this email.</p></div>`
  });
}

module.exports = { sendOtpEmail };
