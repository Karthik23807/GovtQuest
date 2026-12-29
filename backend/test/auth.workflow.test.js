const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const jwt = require('jsonwebtoken');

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
      const user = {
        id: String(nextId++),
        role: 'USER',
        tokenVersion: 0,
        failedLoginAttempts: 0,
        lastFailedLoginAt: null,
        loginDelayedUntil: null,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      users.set(user.email, user);
      return user;
    },
    async findUserByEmail(email) {
      return users.get(email) || null;
    },
    async findUserById(id) {
      return [...users.values()].find((candidate) => candidate.id === id) || null;
    },
    async findUserAuthById(id) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user) return null;
      return {
        id: user.id,
        isEmailVerified: user.isEmailVerified,
        tokenVersion: user.tokenVersion,
        role: user.role ?? 'USER',
      };
    },
    async incrementTokenVersion(id) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user) throw new Error('Test user not found');
      user.tokenVersion = (user.tokenVersion ?? 0) + 1;
      return { id: user.id, tokenVersion: user.tokenVersion };
    },
    async reserveLoginAttempt(email, {
      now = new Date(),
      freeAttempts,
      baseDelayMs,
      maxDelayMs,
      failureWindowMs,
    }) {
      const user = users.get(email);
      if (!user) return { status: 'NOT_FOUND', user: null };
      if (user.loginDelayedUntil && user.loginDelayedUntil > now) {
        return { status: 'DELAYED', user };
      }
      const streakExpired = !user.lastFailedLoginAt
        || now.getTime() - user.lastFailedLoginAt.getTime() >= failureWindowMs;
      const nextAttempts = (streakExpired ? 0 : (user.failedLoginAttempts ?? 0)) + 1;
      const delayMs = nextAttempts <= freeAttempts
        ? 0
        : Math.min(maxDelayMs, baseDelayMs * (2 ** (nextAttempts - freeAttempts - 1)));
      user.failedLoginAttempts = nextAttempts;
      user.lastFailedLoginAt = now;
      user.loginDelayedUntil = delayMs > 0 ? new Date(now.getTime() + delayMs) : null;
      return {
        status: 'RESERVED',
        user: { ...user },
        reservedFailedLoginAttempts: nextAttempts,
        reservedLastFailedLoginAt: now,
      };
    },
    async resetFailedLoginAttemptsIfCurrent({
      id,
      expectedFailedLoginAttempts,
      expectedLastFailedLoginAt,
    }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      const sameTime = (user?.lastFailedLoginAt?.getTime?.() ?? null)
        === (expectedLastFailedLoginAt?.getTime?.() ?? null);
      if (!user || user.failedLoginAttempts !== expectedFailedLoginAttempts || !sameTime) {
        return false;
      }
      user.failedLoginAttempts = 0;
      user.lastFailedLoginAt = null;
      user.loginDelayedUntil = null;
      return true;
    },
    async updateUser(id, data) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user) throw new Error('Test user not found');
      Object.assign(user, data);
      return user;
    },
    async reclaimUnverifiedSignupIfCurrent({
      id,
      expectedOtp,
      expectedExpiresAt,
      expectedAttempts,
      expectedLastSentAt,
      expectedResends,
      now,
      otpTtlCutoff,
      maxAttempts,
      data,
    }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      const sameTime = (a, b) => (a?.getTime?.() ?? null) === (b?.getTime?.() ?? null);
      const expired = (user?.emailVerificationExpiresAt && user.emailVerificationExpiresAt <= now)
        || (user?.emailVerificationExpiresAt === null
          && (user.emailVerificationAttempts < maxAttempts
            || !user.emailVerificationLastSentAt
            || user.emailVerificationLastSentAt <= otpTtlCutoff));
      if (!user || user.isEmailVerified
          || user.emailVerificationOtp !== expectedOtp
          || !sameTime(user.emailVerificationExpiresAt, expectedExpiresAt)
          || user.emailVerificationAttempts !== expectedAttempts
          || !sameTime(user.emailVerificationLastSentAt, expectedLastSentAt)
          || user.emailVerificationResends !== expectedResends
          || !expired) {
        return false;
      }
      Object.assign(user, data);
      return true;
    },
    async clearExpiredEmailVerificationOtp({ id, password, emailVerificationOtp, now }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user || user.isEmailVerified
          || user.password !== password
          || user.emailVerificationOtp !== emailVerificationOtp
          || !user.emailVerificationExpiresAt || user.emailVerificationExpiresAt > now) {
        return false;
      }
      Object.assign(user, {
        emailVerificationOtp: null,
        emailVerificationExpiresAt: null,
        emailVerificationAttempts: 0,
      });
      return true;
    },
    async updateEmailVerificationIfCurrent({
      id,
      password,
      emailVerificationOtp,
      emailVerificationAttempts,
      now,
      data,
    }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user || user.isEmailVerified
          || user.password !== password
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
      password,
      emailVerificationLastSentAt,
      emailVerificationResends,
      data,
    }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      const sameSentAt = (user?.emailVerificationLastSentAt?.getTime?.() ?? null)
        === (emailVerificationLastSentAt?.getTime?.() ?? null);
      if (!user || user.isEmailVerified || user.password !== password || !sameSentAt
          || user.emailVerificationResends !== emailVerificationResends) {
        return false;
      }
      Object.assign(user, data);
      return true;
    },
    async rollbackEmailVerificationSendIfCurrent({
      id,
      password,
      expectedLastSentAt,
      data,
    }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      const sameSentAt = (user?.emailVerificationLastSentAt?.getTime?.() ?? null)
        === (expectedLastSentAt?.getTime?.() ?? null);
      if (!user || user.isEmailVerified || user.password !== password || !sameSentAt) {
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
      sentCodes.push({ email: message.email, otp: message.otp, frontendUrl: message.frontendUrl });
    },
  },
};

process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';
const tokenPath = require.resolve('../src/modules/auth/auth.tokens');
const tokens = require(tokenPath);
tokens.generateOtp = () => String(nextCode++).padStart(6, '0');

const app = require('../src/app');

function applySetCookies(jar, setCookies) {
  for (const raw of setCookies) {
    const [pair, ...attributes] = raw.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const name = pair.slice(0, eqIndex).trim();
    const value = decodeURIComponent(pair.slice(eqIndex + 1).trim());
    const hasPastExpires = attributes.some((attr) => /^expires=.*1970/i.test(attr.trim()));
    if (!value || hasPastExpires) {
      jar.delete(name);
    } else {
      jar.set(name, value);
    }
  }
}

function formatCookieHeader(jar) {
  return [...jar.entries()].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('; ');
}

function createClient(baseUrl) {
  const jar = new Map();

  async function ensureCsrf() {
    let token = jar.get('__Host-gq_csrf') || jar.get('gq_csrf');
    if (token) return token;

    const response = await fetch(`${baseUrl}/api/auth/csrf-token`, {
      headers: jar.size ? { cookie: formatCookieHeader(jar) } : undefined,
    });
    const setCookies = response.headers.getSetCookie();
    applySetCookies(jar, setCookies);
    token = jar.get('__Host-gq_csrf') || jar.get('gq_csrf');
    return token;
  }

  return {
    jar,
    ensureCsrf,
    async post(path, body, { csrf = true, headers = {} } = {}) {
      const requestHeaders = { 'content-type': 'application/json', ...headers };
      if (csrf && !('x-csrf-token' in requestHeaders)) {
        const csrfToken = await ensureCsrf();
        if (csrfToken) requestHeaders['x-csrf-token'] = csrfToken;
      }
      if (!('cookie' in requestHeaders) && jar.size) {
        requestHeaders.cookie = formatCookieHeader(jar);
      }
      const response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: requestHeaders,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const setCookies = response.headers.getSetCookie();
      if (!('cookie' in headers)) {
        applySetCookies(jar, setCookies);
      }
      return { status: response.status, setCookies, body: await response.json() };
    },
    async get(path, { headers = {} } = {}) {
      const requestHeaders = { ...headers };
      if (!('cookie' in requestHeaders) && jar.size) {
        requestHeaders.cookie = formatCookieHeader(jar);
      }
      const response = await fetch(`${baseUrl}${path}`, { headers: requestHeaders });
      const setCookies = response.headers.getSetCookie();
      if (!('cookie' in headers)) {
        applySetCookies(jar, setCookies);
      }
      return { status: response.status, setCookies, body: await response.json() };
    },
  };
}

test('signup, OTP verification, resend limits, HttpOnly cookie login, CSRF, and revocation flow', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const client = createClient(baseUrl);

  for (const allowedOrigin of ['http://localhost:5173', 'http://localhost:4173', 'http://localhost:5174']) {
    const preflight = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'OPTIONS',
      headers: {
        origin: allowedOrigin,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type,x-csrf-token',
      },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), allowedOrigin);
    assert.equal(preflight.headers.get('access-control-allow-credentials'), 'true');
    assert.equal(preflight.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(preflight.headers.get('x-frame-options'), 'DENY');
    assert.equal(preflight.headers.get('x-powered-by'), null);
  }

  const disallowedCors = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      origin: 'https://evil.example.com',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ email: 'workflow@example.com', password: 'CorrectHorse1!' }),
  });
  assert.equal(disallowedCors.status, 403);
  const disallowedCorsBody = await disallowedCors.json();
  assert.equal(disallowedCorsBody.error.code, 'CORS_ORIGIN_DENIED');

  const missingCsrf = await client.post(
    '/api/auth/login',
    { email: 'workflow@example.com', password: 'CorrectHorse1!' },
    { csrf: false },
  );
  assert.equal(missingCsrf.status, 403);
  assert.equal(missingCsrf.body.error.code, 'CSRF_TOKEN_INVALID');

  const crossSiteRequest = await client.post('/api/auth/login', {
    email: 'workflow@example.com', password: 'CorrectHorse1!',
  }, {
    headers: { 'sec-fetch-site': 'cross-site' },
  });
  assert.equal(crossSiteRequest.status, 403);
  assert.equal(crossSiteRequest.body.error.code, 'CSRF_ORIGIN_DENIED');

  const signup = await client.post('/api/auth/signup', {
    name: 'Test User', email: 'workflow@example.com', password: 'CorrectHorse1!',
  }, {
    headers: { origin: 'http://localhost:5174' },
  });
  assert.equal(signup.status, 201);
  assert.equal(signup.body.data.emailSent, true);
  assert.equal(sentCodes[0].frontendUrl, undefined);
  assert.equal(JSON.stringify(signup.body).includes(sentCodes[0].otp), false);
  assert.notEqual(users.get('workflow@example.com').password, 'CorrectHorse1!');

  const duplicate = await client.post('/api/auth/signup', {
    name: 'Test User', email: 'workflow@example.com', password: 'CorrectHorse1!',
  });
  assert.equal(duplicate.status, 409);

  const blockedLogin = await client.post('/api/auth/login', {
    email: 'workflow@example.com', password: 'CorrectHorse1!',
  });
  assert.equal(blockedLogin.status, 403);
  assert.equal(blockedLogin.body.error.code, 'EMAIL_NOT_VERIFIED');

  const badCode = await client.post('/api/auth/verify-email', {
    email: 'workflow@example.com', otp: '999999', password: 'CorrectHorse1!',
  });
  assert.equal(badCode.status, 400);
  assert.equal(badCode.body.error.code, 'INVALID_OTP');

  const verified = await client.post('/api/auth/verify-email', {
    email: 'workflow@example.com', otp: sentCodes[0].otp, password: 'CorrectHorse1!',
  });
  assert.equal(verified.status, 200);
  assert.equal(users.get('workflow@example.com').emailVerificationOtp, null);

  const reused = await client.post('/api/auth/verify-email', {
    email: 'workflow@example.com', otp: sentCodes[0].otp, password: 'CorrectHorse1!',
  });
  assert.equal(reused.status, 400);

  const unauthenticatedMe = await client.get('/api/auth/me');
  assert.equal(unauthenticatedMe.status, 401);
  assert.equal(unauthenticatedMe.body.error.code, 'AUTHENTICATION_REQUIRED');

  const csrfBeforeLogin = client.jar.get('gq_csrf');
  const sessionLogin = await client.post('/api/auth/login', {
    email: 'workflow@example.com', password: 'CorrectHorse1!', remember: false,
  });
  assert.equal(sessionLogin.status, 200);
  assert.equal(sessionLogin.body.data.token, undefined);
  assert.equal(sessionLogin.body.data.user.isEmailVerified, true);
  assert.notEqual(client.jar.get('gq_csrf'), csrfBeforeLogin);

  const sessionSetCookie = sessionLogin.setCookies.find((c) => c.startsWith('gq_session='));
  assert.ok(sessionSetCookie);
  assert.match(sessionSetCookie, /HttpOnly/i);
  assert.match(sessionSetCookie, /SameSite=Lax/i);
  assert.match(sessionSetCookie, /Path=\//i);
  assert.doesNotMatch(sessionSetCookie, /Max-Age=/i);
  assert.doesNotMatch(sessionSetCookie, /Expires=/i);

  const sessionJwt = client.jar.get('gq_session');
  const sessionClaims = jwt.verify(sessionJwt, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  assert.equal(sessionClaims.exp - sessionClaims.iat, 24 * 60 * 60);

  const rememberLogin = await client.post('/api/auth/login', {
    email: 'workflow@example.com', password: 'CorrectHorse1!', remember: true,
  });
  assert.equal(rememberLogin.status, 200);
  assert.equal(rememberLogin.body.data.token, undefined);
  const rememberSetCookie = rememberLogin.setCookies.find((c) => c.startsWith('gq_session='));
  assert.ok(rememberSetCookie);
  assert.match(rememberSetCookie, /Max-Age=604800/i);
  const rememberJwt = client.jar.get('gq_session');
  const rememberClaims = jwt.verify(rememberJwt, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  assert.equal(rememberClaims.exp - rememberClaims.iat, 7 * 24 * 60 * 60);

  const bearerOnly = await client.get('/api/auth/me', {
    headers: { cookie: '', authorization: `Bearer ${rememberJwt}` },
  });
  assert.equal(bearerOnly.status, 401);
  assert.equal(bearerOnly.body.error.code, 'AUTHENTICATION_REQUIRED');

  const currentUser = await client.get('/api/auth/me');
  assert.equal(currentUser.status, 200);
  assert.equal(currentUser.body.data.email, 'workflow@example.com');

  const legacyToken = jwt.sign(
    { sub: users.get('workflow@example.com').id },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h' },
  );
  const legacySession = await client.get('/api/auth/me', {
    headers: { cookie: `gq_session=${encodeURIComponent(legacyToken)}` },
  });
  assert.equal(legacySession.status, 401);
  assert.equal(legacySession.body.error.code, 'INVALID_TOKEN');

  const logoutWithoutCsrf = await client.post('/api/auth/logout', undefined, { csrf: false });
  assert.equal(logoutWithoutCsrf.status, 403);
  assert.equal(logoutWithoutCsrf.body.error.code, 'CSRF_TOKEN_INVALID');

  const savedOldCookie = `gq_session=${encodeURIComponent(rememberJwt)}`;
  const logoutResponse = await client.post('/api/auth/logout');
  assert.equal(logoutResponse.status, 200);
  assert.equal(users.get('workflow@example.com').tokenVersion, 1);
  assert.equal(client.jar.has('gq_session'), false);
  const clearedSetCookie = logoutResponse.setCookies.find((c) => c.startsWith('gq_session='));
  assert.ok(clearedSetCookie);
  assert.match(clearedSetCookie, /Expires=Thu, 01 Jan 1970/i);

  const revokedMe = await client.get('/api/auth/me', {
    headers: { cookie: savedOldCookie },
  });
  assert.equal(revokedMe.status, 401);
  assert.equal(revokedMe.body.error.code, 'INVALID_TOKEN');

  const relogin = await client.post('/api/auth/login', {
    email: 'workflow@example.com', password: 'CorrectHorse1!',
  });
  assert.equal(relogin.status, 200);
  const refreshedMe = await client.get('/api/auth/me');
  assert.equal(refreshedMe.status, 200);

  // An old revoked cookie passed to logout must clear the cookie without revoking the newer session.
  const staleLogout = await client.post('/api/auth/logout', undefined, {
    headers: {
      cookie: `${savedOldCookie}; gq_csrf=${encodeURIComponent(client.jar.get('gq_csrf'))}`,
    },
  });
  assert.equal(staleLogout.status, 200);
  assert.equal(users.get('workflow@example.com').tokenVersion, 1);
  assert.equal((await client.get('/api/auth/me')).status, 200);

  // An expired token passed to logout must still succeed and clear the cookie.
  const expiredJwt = jwt.sign(
    { sub: users.get('workflow@example.com').id, ver: 1 },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: -10 },
  );
  const expiredLogout = await client.post('/api/auth/logout', undefined, {
    headers: {
      cookie: `gq_session=${encodeURIComponent(expiredJwt)}; gq_csrf=${encodeURIComponent(client.jar.get('gq_csrf'))}`,
    },
  });
  assert.equal(expiredLogout.status, 200);
  assert.ok(expiredLogout.setCookies.find((c) => c.startsWith('gq_session=') && /Expires=Thu, 01 Jan 1970/i.test(c)));
  assert.equal(users.get('workflow@example.com').tokenVersion, 1);

  const oldTokenStillRevoked = await client.get('/api/auth/me', {
    headers: { cookie: savedOldCookie },
  });
  assert.equal(oldTokenStillRevoked.status, 401);

  const invalidSession = await client.get('/api/auth/me', {
    headers: { cookie: 'gq_session=not-a-valid-token' },
  });
  assert.equal(invalidSession.status, 401);

  const [headerPart, payloadPart] = rememberJwt.split('.');
  const tamperedHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const algNoneToken = `${tamperedHeader}.${payloadPart}.`;
  const algNoneSession = await client.get('/api/auth/me', {
    headers: { cookie: `gq_session=${encodeURIComponent(algNoneToken)}` },
  });
  assert.equal(algNoneSession.status, 401);
  const tamperedToken = `${headerPart}.${payloadPart}.invalid-signature`;
  const tamperedSession = await client.get('/api/auth/me', {
    headers: { cookie: `gq_session=${encodeURIComponent(tamperedToken)}` },
  });
  assert.equal(tamperedSession.status, 401);

  const expiredSignup = await client.post('/api/auth/signup', {
    name: 'Expired User', email: 'expired@example.com', password: 'CorrectHorse1!',
  });
  assert.equal(expiredSignup.status, 201);
  users.get('expired@example.com').emailVerificationExpiresAt = new Date(Date.now() - 1000);
  const expired = await client.post('/api/auth/verify-email', {
    email: 'expired@example.com', otp: sentCodes.at(-1).otp, password: 'CorrectHorse1!',
  });
  assert.equal(expired.status, 400);
  assert.equal(expired.body.error.code, 'OTP_EXPIRED');

  const limitedSignup = await client.post('/api/auth/signup', {
    name: 'Limited User', email: 'limited@example.com', password: 'CorrectHorse1!',
  });
  assert.equal(limitedSignup.status, 201);
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const incorrect = await client.post('/api/auth/verify-email', {
      email: 'limited@example.com', otp: '999999', password: 'CorrectHorse1!',
    });
    assert.equal(incorrect.status, attempt >= 5 ? 429 : 400);
    if (attempt >= 5) {
      assert.equal(incorrect.body.error.code, 'OTP_ATTEMPTS_EXCEEDED');
    }
  }

  const lockedUser = users.get('limited@example.com');
  assert.equal(lockedUser.emailVerificationOtp, null);
  lockedUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
  const resent = await client.post('/api/auth/resend-otp', {
    email: 'limited@example.com', password: 'CorrectHorse1!',
  });
  assert.equal(resent.status, 200);
  assert.equal(JSON.stringify(resent.body).includes(sentCodes.at(-1).otp), false);
  assert.equal(users.get('limited@example.com').emailVerificationAttempts, 0);

  lockedUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
  const resendsBeforeFailure = lockedUser.emailVerificationResends;
  shouldFailEmail = true;
  const failedResend = await client.post('/api/auth/resend-otp', {
    email: 'limited@example.com', password: 'CorrectHorse1!',
  });
  shouldFailEmail = false;
  assert.equal(failedResend.status, 503);
  assert.equal(lockedUser.emailVerificationResends, resendsBeforeFailure);

  for (let resend = 0; resend < 4; resend += 1) {
    lockedUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
    const response = await client.post('/api/auth/resend-otp', {
      email: 'limited@example.com', password: 'CorrectHorse1!',
    });
    assert.equal(response.status, 200);
  }
  lockedUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
  const overLimit = await client.post('/api/auth/resend-otp', {
    email: 'limited@example.com', password: 'CorrectHorse1!',
  });
  assert.equal(overLimit.status, 429);
  assert.equal(overLimit.body.error.code, 'OTP_RESEND_LIMIT');

  const unknownLogin = await client.post('/api/auth/login', {
    email: 'nobody@example.com', password: 'CorrectHorse1!',
  });
  const wrongPasswordLogin = await client.post('/api/auth/login', {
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

  // 3 logout calls counted above (logoutResponse, staleLogout, expiredLogout) + 57 = 60.
  for (let request = 0; request < 57; request += 1) {
    const attempt = await client.post('/api/auth/logout');
    assert.equal(attempt.status, 200);
  }
  const logoutRateLimited = await client.post('/api/auth/logout');
  assert.equal(logoutRateLimited.status, 429);
  assert.equal(logoutRateLimited.body.error.code, 'LOGOUT_RATE_LIMITED');
});

test('production cookie names (__Host-gq_session, __Host-gq_csrf) and strict CORS origins', async (t) => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousFrontendUrl = process.env.FRONTEND_URL;
  const previousFrontendOrigins = process.env.FRONTEND_ORIGINS;

  process.env.NODE_ENV = 'production';
  process.env.FRONTEND_URL = 'https://govtquest.vercel.app';
  delete process.env.FRONTEND_ORIGINS;

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    process.env.NODE_ENV = previousNodeEnv;
    if (previousFrontendUrl === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = previousFrontendUrl;
    if (previousFrontendOrigins === undefined) delete process.env.FRONTEND_ORIGINS;
    else process.env.FRONTEND_ORIGINS = previousFrontendOrigins;
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const client = createClient(baseUrl);

  const allowedProdOrigin = await fetch(`${baseUrl}/api/auth/csrf-token`, {
    headers: { origin: 'https://govtquest.vercel.app' },
  });
  assert.equal(allowedProdOrigin.status, 200);
  assert.equal(allowedProdOrigin.headers.get('access-control-allow-origin'), 'https://govtquest.vercel.app');

  const blockedLocalInProd = await fetch(`${baseUrl}/api/auth/csrf-token`, {
    headers: { origin: 'http://localhost:5173' },
  });
  assert.equal(blockedLocalInProd.status, 403);

  const csrfToken = await client.ensureCsrf();
  assert.ok(csrfToken);
  assert.ok(client.jar.get('__Host-gq_csrf'));

  const prodLogin = await client.post('/api/auth/login', {
    email: 'workflow@example.com', password: 'CorrectHorse1!', remember: true,
  });
  assert.equal(prodLogin.status, 200);
  assert.equal(prodLogin.body.data.token, undefined);

  const prodSessionCookie = prodLogin.setCookies.find((c) => c.startsWith('__Host-gq_session='));
  const prodCsrfCookie = prodLogin.setCookies.find((c) => c.startsWith('__Host-gq_csrf='));
  assert.ok(prodSessionCookie);
  assert.ok(prodCsrfCookie);
  assert.match(prodSessionCookie, /HttpOnly/i);
  assert.match(prodSessionCookie, /Secure/i);
  assert.match(prodSessionCookie, /Path=\//i);
  assert.match(prodSessionCookie, /SameSite=Lax/i);
  assert.doesNotMatch(prodSessionCookie, /Domain=/i);
  assert.match(prodCsrfCookie, /Secure/i);
  assert.match(prodCsrfCookie, /Path=\//i);
  assert.doesNotMatch(prodCsrfCookie, /HttpOnly/i);
  assert.doesNotMatch(prodCsrfCookie, /Domain=/i);

  const prodMe = await client.get('/api/auth/me');
  assert.equal(prodMe.status, 200);
});
