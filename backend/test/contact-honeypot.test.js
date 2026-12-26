const assert = require('node:assert/strict');
const { once } = require('node:events');
const path = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');

const storedMessages = [];
const sentEmails = [];
let nextId = 1;

const contactRepoPath = require.resolve('../src/modules/contact/contact.repository');
require.cache[contactRepoPath] = {
  id: contactRepoPath,
  filename: contactRepoPath,
  loaded: true,
  exports: {
    async createContactMessage(data) {
      const record = { id: `msg-${nextId++}`, ...data, createdAt: new Date() };
      storedMessages.push(record);
      return record;
    },
    async updateContactMessageStatus(id, status) {
      const record = storedMessages.find((item) => item.id === id);
      if (record) record.status = status;
      return record;
    },
  },
};

const emailServicePath = require.resolve('../src/services/email.service');
require.cache[emailServicePath] = {
  id: emailServicePath,
  filename: emailServicePath,
  loaded: true,
  exports: {
    async sendVerificationEmail() {},
    async sendPasswordResetOtp() {},
    async sendContactNotification(payload) {
      sentEmails.push(payload);
    },
  },
};

process.env.NODE_ENV = 'development';
const app = require('../src/app');

async function loadFrontendContactSchema() {
  const validatorPath = path.resolve(__dirname, '../../frontend/src/lib/validators.js');
  const mod = await import(pathToFileURL(validatorPath).href);
  return mod.contactSchema;
}

async function createCsrfHeaders(baseUrl) {
  const response = await fetch(`${baseUrl}/api/auth/csrf-token`);
  let csrfCookie = '';
  for (const raw of response.headers.getSetCookie()) {
    const [pair] = raw.split(';');
    const [name, value] = pair.split('=');
    if (name?.trim() === 'gq_csrf') {
      csrfCookie = decodeURIComponent(value.trim());
    }
  }
  return {
    'content-type': 'application/json',
    'x-csrf-token': csrfCookie,
    cookie: `gq_csrf=${encodeURIComponent(csrfCookie)}`,
  };
}

test('frontend contactSchema preserves honeypot website field and backend discards filled honeypots while accepting normal submissions', async (t) => {
  const feContactSchema = await loadFrontendContactSchema();

  const botParsed = feContactSchema.safeParse({
    name: 'Spam Bot',
    email: 'bot@example.com',
    subject: 'Automated offer',
    message: 'Check out this promotional link right now.',
    website: 'https://spam.example.com',
  });
  assert.equal(botParsed.success, true);
  assert.equal(botParsed.data.website, 'https://spam.example.com');

  const normalParsed = feContactSchema.safeParse({
    name: 'Arun Kumar',
    email: 'arun@example.com',
    subject: 'TNPSC Syllabus',
    message: 'Please share the updated TNPSC Group 4 syllabus.',
    website: '',
  });
  assert.equal(normalParsed.success, true);
  assert.equal(normalParsed.data.website, '');

  const omittedWebsiteParsed = feContactSchema.safeParse({
    name: 'Arun Kumar',
    email: 'arun@example.com',
    subject: 'TNPSC Syllabus',
    message: 'Please share the updated TNPSC Group 4 syllabus.',
  });
  assert.equal(omittedWebsiteParsed.success, true);
  assert.equal(omittedWebsiteParsed.data.website, undefined);

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const headers = await createCsrfHeaders(baseUrl);

  // Simulate Contact.jsx sending the frontend-validated payload with filled honeypot.
  const honeypotResponse = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ...botParsed.data,
      website: botParsed.data.website || '',
    }),
  });
  assert.equal(honeypotResponse.status, 200);
  assert.equal(storedMessages.length, 0);
  assert.equal(sentEmails.length, 0);

  // Normal submission with empty website succeeds and persists + emails.
  const normalResponse = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ...normalParsed.data,
      website: normalParsed.data.website || '',
    }),
  });
  assert.equal(normalResponse.status, 201);
  assert.equal(storedMessages.length, 1);
  assert.equal(storedMessages[0].email, 'arun@example.com');
  assert.equal(storedMessages[0].status, 'EMAILED');
  assert.equal(sentEmails.length, 1);
});
