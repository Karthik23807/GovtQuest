const fs = require('node:fs');
const path = require('node:path');
const nodemailer = require('nodemailer');
const ApiError = require('../utils/api-error');

const template = fs.readFileSync(
  path.join(__dirname, '../templates/email/verify-email.html'),
  'utf8',
);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function createTransport() {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASS || process.env.SMTP_PASSWORD;
  if (!user || !pass) {
    throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email delivery is not configured on the server.');
  }

  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : port === 465,
    auth: { user, pass },
  });
}

async function sendVerificationEmail({ email, name, otp }) {
  const transport = createTransport();
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const from = process.env.EMAIL_FROM || `GovtQuest <${user}>`;
  const html = template
    .replaceAll('{{name}}', escapeHtml(name))
    .replaceAll('{{otp}}', escapeHtml(otp))
    .replaceAll('{{minutes}}', '10')
    .replaceAll('{{year}}', String(new Date().getFullYear()));

  try {
    await transport.sendMail({
      from,
      to: email,
      subject: 'Verify Your GovtQuest Account',
      html,
      text: `Hi ${name}, your GovtQuest verification code is ${otp}. It expires in 10 minutes. Never share this code.`,
    });
  } catch {
    throw new ApiError(503, 'EMAIL_DELIVERY_FAILED', 'We could not send the verification email. Please try again.');
  }
}

module.exports = { sendVerificationEmail };
