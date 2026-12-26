const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');

const storedMessages = [];
const sentEmails = [];
let shouldFailDb = false;
let shouldFailEmail = false;
let nextId = 1;

const contactRepoPath = require.resolve('../src/modules/contact/contact.repository');
require.cache[contactRepoPath] = {
  id: contactRepoPath,
  filename: contactRepoPath,
  loaded: true,
  exports: {
    async createContactMessage(data) {
      if (shouldFailDb) {
        const error = new Error('Simulated DB error');
        error.code = 'P2021';
        throw error;
      }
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
      if (shouldFailEmail) {
        const error = new Error('Simulated SMTP outage');
        error.code = 'ESOCKET';
        throw error;
      }
      sentEmails.push(payload);
    },
  },
};

process.env.NODE_ENV = 'development';
const { contactSchema } = require('../src/modules/contact/contact.validation');
const app = require('../src/app');

function createContactClient(baseUrl) {
  let csrfCookie = null;

  async function ensureCsrf() {
    if (csrfCookie) return csrfCookie;
    const response = await fetch(`${baseUrl}/api/auth/csrf-token`);
    for (const raw of response.headers.getSetCookie()) {
      const [pair] = raw.split(';');
      const [name, value] = pair.split('=');
      if (name?.trim() === 'gq_csrf') {
        csrfCookie = decodeURIComponent(value.trim());
      }
    }
    return csrfCookie;
  }

  return async function postContact(body, { csrf = true } = {}) {
    const headers = { 'content-type': 'application/json' };
    if (csrf) {
      const token = await ensureCsrf();
      headers['x-csrf-token'] = token;
      headers.cookie = `gq_csrf=${encodeURIComponent(token)}`;
    }
    const response = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    return { status: response.status, headers: response.headers, body: await response.json() };
  };
}

test('contact validation rejects invalid fields, unknown keys, and header injection', () => {
  assert.equal(contactSchema.safeParse({
    body: {
      name: 'Arun Kumar',
      email: 'invalid-email',
      subject: 'Exam query',
      message: 'Please share TNPSC syllabus details.',
    },
  }).success, false);

  assert.equal(contactSchema.safeParse({
    body: {
      name: 'Arun Kumar',
      email: 'arun@example.com',
      subject: 'Hi',
      message: 'Too short',
    },
  }).success, false);

  assert.equal(contactSchema.safeParse({
    body: {
      name: 'Arun Kumar',
      email: 'arun@example.com',
      subject: 'Exam query',
      message: 'Please share TNPSC syllabus details.',
      extraField: 'unexpected',
    },
  }).success, false);

  assert.equal(contactSchema.safeParse({
    body: {
      name: 'Arun\r\nBcc: attacker@evil.test',
      email: 'arun@example.com',
      subject: 'Exam query',
      message: 'Please share TNPSC syllabus details.',
    },
  }).success, false);

  assert.equal(contactSchema.safeParse({
    body: {
      name: 'Arun Kumar',
      email: 'arun@example.com',
      subject: 'Subject\nInjected-Header: x',
      message: 'Please share TNPSC syllabus details.',
    },
  }).success, false);

  assert.equal(contactSchema.safeParse({
    body: {
      name: 'Arun Kumar',
      email: 'arun@example.com',
      subject: 'Long message test',
      message: 'x'.repeat(2001),
    },
  }).success, false);

  for (const badEmail of ['a..b@example.com', 'a@example..com', 'Display<a@b.com>', 'a,b@c.com', 'arun\0@example.com']) {
    assert.equal(contactSchema.safeParse({
      body: {
        name: 'Arun Kumar',
        email: badEmail,
        subject: 'Exam query',
        message: 'Please share TNPSC syllabus details.',
      },
    }).success, false, `contactSchema should reject ${JSON.stringify(badEmail)}`);
  }

  for (const badControl of ['Arun\0Kumar', 'Arun\x1bKumar']) {
    assert.equal(contactSchema.safeParse({
      body: {
        name: badControl,
        email: 'arun@example.com',
        subject: 'Exam query',
        message: 'Please share TNPSC syllabus details.',
      },
    }).success, false);
    assert.equal(contactSchema.safeParse({
      body: {
        name: 'Arun Kumar',
        email: 'arun@example.com',
        subject: badControl,
        message: 'Please share TNPSC syllabus details.',
      },
    }).success, false);
  }
});

test('contact API handles honeypot, valid submit, email outage fallback, total failure, and 429 rate limit', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const postContact = createContactClient(baseUrl);

  const missingCsrf = await postContact({
    name: 'Arun Kumar',
    email: 'arun@example.com',
    subject: 'Exam query',
    message: 'Testing missing CSRF rejection on contact form.',
  }, { csrf: false });
  assert.equal(missingCsrf.status, 403);
  assert.equal(missingCsrf.body.error.code, 'CSRF_TOKEN_INVALID');

  // 1. Validation failure (counts as 1/5)
  const invalid = await postContact({
    name: 'A',
    email: 'bad',
    subject: 'S',
    message: 'short',
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');

  // 2. Honeypot filled -> silent 200 without DB or email side effects (counts as 2/5)
  const honeypot = await postContact({
    name: 'Bot User',
    email: 'bot@example.com',
    subject: 'Spam offer',
    message: 'Buy cheap links right now at this website.',
    website: 'https://spam.example.com',
  });
  assert.equal(honeypot.status, 200);
  assert.equal(storedMessages.length, 0);
  assert.equal(sentEmails.length, 0);

  // 3. Valid submission -> persisted + emailed (counts as 3/5)
  const valid = await postContact({
    name: '  Priya Dharshini  ',
    email: 'PRIYA@Example.com',
    subject: 'TNPSC Group 2 Query',
    message: 'Can you share the updated eligibility details for TNPSC Group 2?',
  });
  assert.equal(valid.status, 201);
  assert.equal(storedMessages.length, 1);
  assert.equal(storedMessages[0].email, 'priya@example.com');
  assert.equal(storedMessages[0].status, 'EMAILED');
  assert.equal(sentEmails.length, 1);

  // 4. Email outage with DB working -> stored as EMAIL_FAILED, user still gets 201 (counts as 4/5)
  shouldFailEmail = true;
  const emailOutage = await postContact({
    name: 'Karthik',
    email: 'karthik@example.com',
    subject: 'UPSC Query',
    message: 'Testing email fallback persistence when SMTP is unavailable.',
  });
  shouldFailEmail = false;
  assert.equal(emailOutage.status, 201);
  assert.equal(storedMessages.length, 2);
  assert.equal(storedMessages[1].status, 'EMAIL_FAILED');

  // 5. Both DB and email failing -> 503 generic error (counts as 5/5)
  shouldFailDb = true;
  shouldFailEmail = true;
  const bothFailed = await postContact({
    name: 'Karthik',
    email: 'karthik@example.com',
    subject: 'UPSC Query',
    message: 'Testing total outage handling with generic error response.',
  });
  shouldFailDb = false;
  shouldFailEmail = false;
  assert.equal(bothFailed.status, 503);
  assert.equal(bothFailed.body.error.code, 'CONTACT_DELIVERY_FAILED');

  // 6. 6th rapid submission hits 429 rate limit
  const rateLimited = await postContact({
    name: 'Karthik',
    email: 'karthik@example.com',
    subject: 'Rate Limit Check',
    message: 'This sixth rapid submission should hit the rate limit.',
  });
  assert.equal(rateLimited.status, 429);
  assert.equal(rateLimited.body.error.code, 'CONTACT_RATE_LIMITED');
  assert.ok(rateLimited.headers.get('retry-after'));
});
