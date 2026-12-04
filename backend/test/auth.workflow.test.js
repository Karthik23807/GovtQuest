const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');

const users = new Map();
const sentCodes = [];
let nextId = 1;
let nextCode = 1;

const repositoryPath = require.resolve('../src/modules/auth/auth.repository');
require.cache[repositoryPath] = {
  id: repositoryPath,
  filename: repositoryPath,
  loaded: true,
  exports: {
    async createUser(data) {
      if (users.has(data.email)) {
        const error = new Error('Unique constraint failed');
        error.code = 'P2002';
        throw error;
      }
      const user = { id: String(nextId++), ...data, createdAt: new Date(), updatedAt: new Date() };
      users.set(user.email, user);
      return user;
    },
    async findUserByEmail(email) {
      return users.get(email) || null;
    },
    async findUserById(id) {
      return [...users.values()].find((candidate) => candidate.id === id) || null;
    },
    async updateUser(id, data) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user) throw new Error('Test user not found');
      Object.assign(user, data);
      return user;
    },
    async updateEmailVerificationIfCurrent({ id, emailVerificationOtp, emailVerificationAttempts, now, data }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user || user.isEmailVerified
          || user.emailVerificationOtp !== emailVerificationOtp
          || user.emailVerificationAttempts !== emailVerificationAttempts
          || !user.emailVerificationExpiresAt || user.emailVerificationExpiresAt <= now) {
        return false;
      }
      Object.assign(user, data);
      return true;
    },
    async updateEmailVerificationResendIfCurrent({
      id,
      emailVerificationLastSentAt,
      emailVerificationResends,
      data,
    }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      const sameSentAt = (user?.emailVerificationLastSentAt?.getTime?.() ?? null)
        === (emailVerificationLastSentAt?.getTime?.() ?? null);
      if (!user || user.isEmailVerified || !sameSentAt
          || user.emailVerificationResends !== emailVerificationResends) {
        return false;
      }
      Object.assign(user, data);
      return true;
    },
  },
};

let shouldFailEmail = false;
const emailServicePath = require.resolve('../src/services/email.service');
require.cache[emailServicePath] = {
  id: emailServicePath,
  filename: emailServicePath,
  loaded: true,
  exports: {
    async sendVerificationEmail(message) {
      if (shouldFailEmail) {
        const error = new Error('Simulated SMTP outage');
        error.code = 'ESOCKET';
        throw error;
      }
      sentCodes.push({ email: message.email, otp: message.otp });
    },
  },
};

process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';
const tokenPath = require.resolve('../src/modules/auth/auth.tokens');
const tokens = require(tokenPath);
tokens.generateOtp = () => String(nextCode++).padStart(6, '0');

const app = require('../src/app');

async function post(baseUrl, path, body) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

async function get(baseUrl, path, token) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  return { status: response.status, body: await response.json() };
}

test('signup, OTP verification, resend limits, and password login API flow', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const preflight = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'OPTIONS',
    headers: {
      origin: 'http://localhost:5174',
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'content-type',
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:5174');
  assert.equal(preflight.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(preflight.headers.get('x-frame-options'), 'DENY');
  assert.equal(preflight.headers.get('x-powered-by'), null);

  const disallowedCors = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      origin: 'https://evil.example.com',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ email: 'workflow@example.com', password: 'correct-horse-battery' }),
  });
  assert.equal(disallowedCors.status, 403);
  const disallowedCorsBody = await disallowedCors.json();
  assert.equal(disallowedCorsBody.error.code, 'CORS_ORIGIN_DENIED');

  const signup = await post(baseUrl, '/api/auth/signup', {
    name: 'Test User', email: 'workflow@example.com', password: 'correct-horse-battery',
  });
  assert.equal(signup.status, 201);
  assert.equal(signup.body.data.emailSent, true);
  assert.equal(JSON.stringify(signup.body).includes(sentCodes[0].otp), false);
  assert.notEqual(users.get('workflow@example.com').password, 'correct-horse-battery');

  const duplicate = await post(baseUrl, '/api/auth/signup', {
    name: 'Test User', email: 'workflow@example.com', password: 'correct-horse-battery',
  });
  assert.equal(duplicate.status, 409);

  const blockedLogin = await post(baseUrl, '/api/auth/login', {
    email: 'workflow@example.com', password: 'correct-horse-battery',
  });
  assert.equal(blockedLogin.status, 403);
  assert.equal(blockedLogin.body.error.code, 'EMAIL_NOT_VERIFIED');

  const badCode = await post(baseUrl, '/api/auth/verify-email', {
    email: 'workflow@example.com', otp: '999999',
  });
  assert.equal(badCode.status, 400);
  assert.equal(badCode.body.error.code, 'INVALID_OTP');

  const verified = await post(baseUrl, '/api/auth/verify-email', {
    email: 'workflow@example.com', otp: sentCodes[0].otp,
  });
  assert.equal(verified.status, 200);
  assert.equal(users.get('workflow@example.com').emailVerificationOtp, null);

  const reused = await post(baseUrl, '/api/auth/verify-email', {
    email: 'workflow@example.com', otp: sentCodes[0].otp,
  });
  assert.equal(reused.status, 400);

  const login = await post(baseUrl, '/api/auth/login', {
    email: 'workflow@example.com', password: 'correct-horse-battery',
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.data.token);
  assert.equal(login.body.data.user.isEmailVerified, true);

  const currentUser = await get(baseUrl, '/api/auth/me', login.body.data.token);
  assert.equal(currentUser.status, 200);
  assert.equal(currentUser.body.data.email, 'workflow@example.com');

  const invalidSession = await get(baseUrl, '/api/auth/me', 'not-a-valid-token');
  assert.equal(invalidSession.status, 401);

  const [headerPart, payloadPart] = login.body.data.token.split('.');
  const tamperedHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const algNoneToken = `${tamperedHeader}.${payloadPart}.`;
  const algNoneSession = await get(baseUrl, '/api/auth/me', algNoneToken);
  assert.equal(algNoneSession.status, 401);
  const tamperedToken = `${headerPart}.${payloadPart}.invalid-signature`;
  const tamperedSession = await get(baseUrl, '/api/auth/me', tamperedToken);
  assert.equal(tamperedSession.status, 401);

  const expiredSignup = await post(baseUrl, '/api/auth/signup', {
    name: 'Expired User', email: 'expired@example.com', password: 'correct-horse-battery',
  });
  assert.equal(expiredSignup.status, 201);
  users.get('expired@example.com').emailVerificationExpiresAt = new Date(Date.now() - 1000);
  const expired = await post(baseUrl, '/api/auth/verify-email', {
    email: 'expired@example.com', otp: sentCodes.at(-1).otp,
  });
  assert.equal(expired.status, 400);
  assert.equal(expired.body.error.code, 'OTP_EXPIRED');

  const limitedSignup = await post(baseUrl, '/api/auth/signup', {
    name: 'Limited User', email: 'limited@example.com', password: 'correct-horse-battery',
  });
  assert.equal(limitedSignup.status, 201);
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const incorrect = await post(baseUrl, '/api/auth/verify-email', {
      email: 'limited@example.com', otp: '999999',
    });
    assert.equal(incorrect.status, attempt >= 5 ? 429 : 400);
    if (attempt >= 5) {
      assert.equal(incorrect.body.error.code, 'OTP_ATTEMPTS_EXCEEDED');
    }
  }

  const lockedUser = users.get('limited@example.com');
  assert.equal(lockedUser.emailVerificationOtp, null);
  lockedUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
  const resent = await post(baseUrl, '/api/auth/resend-otp', { email: 'limited@example.com' });
  assert.equal(resent.status, 200);
  assert.equal(JSON.stringify(resent.body).includes(sentCodes.at(-1).otp), false);
  assert.equal(users.get('limited@example.com').emailVerificationAttempts, 0);

  lockedUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
  const resendsBeforeFailure = lockedUser.emailVerificationResends;
  shouldFailEmail = true;
  const failedResend = await post(baseUrl, '/api/auth/resend-otp', { email: 'limited@example.com' });
  shouldFailEmail = false;
  assert.equal(failedResend.status, 503);
  assert.equal(lockedUser.emailVerificationResends, resendsBeforeFailure);

  for (let resend = 0; resend < 4; resend += 1) {
    lockedUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
    const response = await post(baseUrl, '/api/auth/resend-otp', { email: 'limited@example.com' });
    assert.equal(response.status, 200);
  }
  lockedUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
  const overLimit = await post(baseUrl, '/api/auth/resend-otp', { email: 'limited@example.com' });
  assert.equal(overLimit.status, 429);
  assert.equal(overLimit.body.error.code, 'OTP_RESEND_LIMIT');

  const unknownLogin = await post(baseUrl, '/api/auth/login', {
    email: 'nobody@example.com', password: 'correct-horse-battery',
  });
  const wrongPasswordLogin = await post(baseUrl, '/api/auth/login', {
    email: 'workflow@example.com', password: 'wrong-password-123',
  });
  assert.equal(unknownLogin.status, 401);
  assert.equal(wrongPasswordLogin.status, 401);
  assert.equal(unknownLogin.body.error.code, wrongPasswordLogin.body.error.code);
  assert.equal(unknownLogin.body.error.message, wrongPasswordLogin.body.error.message);

  const malformedJson = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"email":',
  });
  assert.equal(malformedJson.status, 400);
  const malformedJsonBody = await malformedJson.json();
  assert.equal(malformedJsonBody.error.code, 'INVALID_JSON');

  const oversizedBody = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'a@b.co', password: 'x'.repeat(12_000) }),
  });
  assert.equal(oversizedBody.status, 413);
  const oversizedJsonBody = await oversizedBody.json();
  assert.equal(oversizedJsonBody.error.code, 'PAYLOAD_TOO_LARGE');
});
