const assert = require('node:assert/strict');
const { test } = require('node:test');

const nodemailer = require('nodemailer');
let transportOptions;
let sentMessage;
nodemailer.createTransport = (options) => {
  transportOptions = options;
  return {
    async sendMail(message) {
      sentMessage = message;
      return { accepted: [message.to] };
    },
  };
};

process.env.EMAIL_USER = 'account@example.test';
process.env.EMAIL_PASS = 'test-only-secret';
process.env.EMAIL_FROM = 'GovtQuest <account@example.test>';
process.env.EMAIL_HOST = '';
process.env.EMAIL_PORT = '';
process.env.SMTP_HOST = 'smtp.zoho.in';
process.env.SMTP_PORT = '465';
process.env.SMTP_SECURE = 'true';
process.env.FRONTEND_URL = 'http://localhost:5173';

const { sendPasswordResetOtp, sendVerificationEmail, sendContactNotification } = require('../src/services/email.service');

test('verification mail always uses server-configured FRONTEND_URL and ignores caller origin overrides', async () => {
  await sendVerificationEmail({
    email: 'student@example.test',
    name: 'Student',
    otp: '042615',
    expiresInMinutes: 10,
    frontendUrl: 'https://spoofed.example.test',
  });

  assert.match(sentMessage.html, /http:\/\/localhost:5173\/verify-email\?email=student%40example\.test/);
  assert.match(sentMessage.text, /http:\/\/localhost:5173\/verify-email\?email=student%40example\.test/);
  assert.doesNotMatch(sentMessage.html, /spoofed\.example\.test/);
});

test('verification mail requires configured frontend URL in production', async (t) => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousFrontendUrl = process.env.FRONTEND_URL;
  process.env.NODE_ENV = 'production';
  process.env.FRONTEND_URL = '';
  t.after(() => {
    process.env.NODE_ENV = previousNodeEnv;
    process.env.FRONTEND_URL = previousFrontendUrl;
  });

  await assert.rejects(
    () => sendVerificationEmail({
      email: 'student@example.test',
      name: 'Student',
      otp: '042615',
      expiresInMinutes: 10,
      frontendUrl: 'http://localhost:5174',
    }),
    (error) => error?.statusCode === 503 && error?.code === 'EMAIL_NOT_CONFIGURED',
  );
});

test('password reset mail uses the configured Zoho SMTP transport and branded OTP template', async () => {
  await sendPasswordResetOtp({
    email: 'student@example.test',
    name: '<Student>',
    otp: '042615',
    expiresInMinutes: 5,
  });

  assert.equal(transportOptions.host, 'smtp.zoho.in');
  assert.equal(transportOptions.port, 465);
  assert.equal(transportOptions.secure, true);
  assert.equal(transportOptions.auth.user, 'account@example.test');
  assert.equal(sentMessage.to, 'student@example.test');
  assert.equal(sentMessage.from, 'GovtQuest <account@example.test>');
  assert.match(sentMessage.subject, /password reset code/i);
  assert.match(sentMessage.html, /042615/);
  assert.match(sentMessage.html, /&lt;Student&gt;/);
  assert.match(sentMessage.html, /expires in <strong[^>]*>5 minutes<\/strong>/);
  assert.match(sentMessage.html, /never share this code/i);
  assert.match(sentMessage.text, /can only be used once/i);
  assert.doesNotMatch(sentMessage.html, /\{\{\w+\}\}/);
});

test('contact notification email escapes HTML payloads and uses replyTo safely', async () => {
  process.env.CONTACT_TO_EMAIL = 'support@govtquest.example';
  await sendContactNotification({
    name: '<script>alert(1)</script>',
    email: 'aspirant@example.test',
    subject: 'Hello <b>Team</b>',
    message: 'Line 1\n<img src=x onerror=alert(1)>',
    messageId: 'msg-42',
  });

  assert.equal(sentMessage.from, 'GovtQuest <account@example.test>');
  assert.equal(sentMessage.to, 'support@govtquest.example');
  assert.equal(sentMessage.replyTo, 'aspirant@example.test');
  assert.equal(sentMessage.subject, '[GovtQuest Contact] Hello <b>Team</b>');
  assert.doesNotMatch(sentMessage.html, /<script>/i);
  assert.match(sentMessage.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(sentMessage.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(sentMessage.html, /\{\{\w+\}\}/);
});
