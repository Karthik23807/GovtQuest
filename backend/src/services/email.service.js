const fs = require('node:fs');
const path = require('node:path');
const nodemailer = require('nodemailer');
const ApiError = require('../utils/api-error');

const template = fs.readFileSync(
  path.join(__dirname, '../templates/email/verify-email.html'),
  'utf8',
);
const passwordResetTemplate = fs.readFileSync(
  path.join(__dirname, '../templates/email/reset-password.html'),
  'utf8',
);
const contactNotificationTemplate = fs.readFileSync(
  path.join(__dirname, '../templates/email/contact-notification.html'),
  'utf8',
);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function sanitizeHeaderValue(value) {
  return String(value).replace(/[\r\n]+/g, ' ').trim();
}

function createTransport() {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASS || process.env.SMTP_PASSWORD;

  if (!user || !pass) {
    throw new ApiError(
      503,
      'EMAIL_NOT_CONFIGURED',
      'Email delivery is not configured on the server.',
    );
  }

  const port = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 465);
  const secureSetting = process.env.SMTP_SECURE;

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || process.env.SMTP_HOST || 'smtp.zoho.in',
    port,
    secure: secureSetting === undefined ? port === 465 : secureSetting.trim().toLowerCase() === 'true',
    auth: { user, pass },
  });
}

function getConfiguredFrontendUrl() {
  const configured = process.env.FRONTEND_URL
    || process.env.FRONTEND_ORIGIN
    || (process.env.FRONTEND_ORIGINS || '')
      .split(',')
      .map((origin) => origin.trim())
      .find(Boolean);
  if (configured) return configured;
  return process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173';
}

function createVerificationUrl(email) {
  const frontendUrl = getConfiguredFrontendUrl();
  if (!frontendUrl) {
    throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email verification links are not configured on the server.');
  }

  let url;
  try {
    url = new URL('/verify-email', frontendUrl);
  } catch {
    throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email verification links are not configured on the server.');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email verification links are not configured on the server.');
  }

  url.searchParams.set('email', email);
  return url.toString();
}

async function sendVerificationEmail({ email, name, otp, expiresInMinutes }) {
  const transport = createTransport();
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const from = sanitizeHeaderValue(process.env.EMAIL_FROM || `GovtQuest <${user}>`);
  const safeRecipient = sanitizeHeaderValue(email);
  const verificationUrl = createVerificationUrl(safeRecipient);
  const year = String(new Date().getFullYear());
  const minutes = String(expiresInMinutes);
  const values = {
    userName: escapeHtml(name),
    otp: escapeHtml(otp),
    minutes,
    year,
    verificationUrl: escapeHtml(verificationUrl),
  };
  const html = template.replace(/\{\{(userName|otp|minutes|year|verificationUrl)\}\}/g, (match, key) => values[key]);

  try {
    await transport.sendMail({
      from,
      to: safeRecipient,
      subject: 'Your GovtQuest Verification Code',
      html,
      text: [
        `Hello ${name},`,
        '',
        'Please enter this confirmation code in the window where you started creating your GovtQuest account.',
        `Verification code: ${otp}`,
        '',
        'From your device, use the code to confirm your email address.',
        `This code expires in ${minutes} minutes.`,
        '',
        'Or click this button to confirm your email:',
        verificationUrl,
        '',
        "If you didn't create an account on GovtQuest, please ignore this message.",
        '',
        'You have received this notification because you signed up for GovtQuest.',
        'Your Journey. Your Government Career.',
        `Copyright (c) ${year} GovtQuest. All rights reserved.`,
        'This is an automated message. Please do not reply to this email.',
      ].join('\n'),
    });
  } catch {
    throw new ApiError(503, 'EMAIL_DELIVERY_FAILED', 'We could not send the verification email. Please try again.');
  }
}

async function sendPasswordResetOtp({ email, name, otp, expiresInMinutes }) {
  const transport = createTransport();
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const from = sanitizeHeaderValue(process.env.EMAIL_FROM || `GovtQuest <${user}>`);
  const safeRecipient = sanitizeHeaderValue(email);
  const values = {
    userName: escapeHtml(name),
    otp: escapeHtml(otp),
    minutes: String(expiresInMinutes),
    year: String(new Date().getFullYear()),
  };
  const html = passwordResetTemplate.replace(/\{\{(userName|otp|minutes|year)\}\}/g, (match, key) => values[key]);

  try {
    await transport.sendMail({
      from,
      to: safeRecipient,
      subject: 'Your GovtQuest password reset code',
      html,
      text: [
        `Hello ${name},`,
        '',
        'Use this code to reset your GovtQuest password:',
        `Password reset code: ${otp}`,
        '',
        `This code expires in ${expiresInMinutes} minutes and can only be used once.`,
        'For your security, never share this code with anyone. GovtQuest will never ask you to share it.',
        '',
        "If you didn't request a password reset, you can ignore this email. Your password has not been changed.",
        '',
        'Your Journey. Your Government Career.',
        `Copyright (c) ${values.year} GovtQuest. All rights reserved.`,
        'This is an automated message. Please do not reply to this email.',
      ].join('\n'),
    });
  } catch {
    throw new ApiError(503, 'EMAIL_DELIVERY_FAILED', 'We could not send the password reset email.');
  }
}

async function sendContactNotification({ name, email, subject, message, messageId = 'N/A' }) {
  const transport = createTransport();
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const to = sanitizeHeaderValue(
    process.env.CONTACT_TO_EMAIL || process.env.SUPPORT_EMAIL || user || '',
  );
  const from = sanitizeHeaderValue(process.env.EMAIL_FROM || `GovtQuest <${user}>`);
  const safeReplyTo = sanitizeHeaderValue(email);
  const safeSubject = sanitizeHeaderValue(subject);

  if (!to) {
    throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email delivery is not configured on the server.');
  }

  const values = {
    name: escapeHtml(name),
    email: escapeHtml(safeReplyTo),
    subject: escapeHtml(safeSubject),
    message: escapeHtml(message),
    messageId: escapeHtml(messageId),
    year: String(new Date().getFullYear()),
  };
  const html = contactNotificationTemplate.replace(
    /\{\{(name|email|subject|message|messageId|year)\}\}/g,
    (match, key) => values[key],
  );

  try {
    await transport.sendMail({
      from,
      to,
      replyTo: safeReplyTo,
      subject: `[GovtQuest Contact] ${safeSubject}`,
      html,
      text: [
        'New GovtQuest Contact Inquiry',
        `Reference ID: ${messageId}`,
        `Name: ${name}`,
        `Email: ${safeReplyTo}`,
        `Subject: ${safeSubject}`,
        '',
        'Message:',
        message,
      ].join('\n'),
    });
  } catch {
    throw new ApiError(503, 'EMAIL_DELIVERY_FAILED', 'We could not send your contact message.');
  }
}

module.exports = { sendVerificationEmail, sendPasswordResetOtp, sendContactNotification };
