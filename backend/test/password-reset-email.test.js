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

const { sendPasswordResetOtp } = require('../src/services/email.service');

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
