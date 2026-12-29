const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const bcrypt = require('bcrypt');

const users = new Map();
const resetSessions = new Map();
const sentCodes = [];
let nextId = 1;
let nextOtp = 100001;

function sameValue(left, right) {
  if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
  return left === right;
}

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
        return { status: 'DELAYED', user: { ...user } };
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
      if (!user || user.failedLoginAttempts !== expectedFailedLoginAttempts
          || !sameValue(user.lastFailedLoginAt, expectedLastFailedLoginAt)) {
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
    async findPasswordResetSessionByUserId(userId) {
      return resetSessions.get(userId) || null;
    },
    async createPasswordResetSession(data) {
      if (resetSessions.has(data.userId)) {
        const error = new Error('Unique constraint failed');
        error.code = 'P2002';
        throw error;
      }
      const session = { id: `reset-${nextId++}`, ...data };
      resetSessions.set(data.userId, session);
      return session;
    },
    async updatePasswordResetSessionIfUnchanged(session, data) {
      const current = resetSessions.get(session.userId);
      if (!current || Object.keys(session).some((key) => !sameValue(current[key], session[key]))) return false;
      Object.assign(current, data);
      return true;
    },
    async updatePasswordResetOtpIfCurrent({ id, otpHash, otpAttempts, now, data }) {
      const current = [...resetSessions.values()].find((candidate) => candidate.id === id);
      if (!current || current.otpHash !== otpHash || current.otpAttempts !== otpAttempts
          || !current.otpExpiresAt || current.otpExpiresAt <= now) return false;
      Object.assign(current, data);
      return true;
    },
    async clearExpiredPasswordResetOtp({ id, otpHash, now }) {
      const current = [...resetSessions.values()].find((candidate) => candidate.id === id);
      if (!current || current.otpHash !== otpHash || current.otpExpiresAt > now) return { count: 0 };
      Object.assign(current, { otpHash: null, otpExpiresAt: null, otpAttempts: 0 });
      return { count: 1 };
    },
    async findPasswordResetSessionByTokenHash(resetTokenHash) {
      return [...resetSessions.values()].find((candidate) => candidate.resetTokenHash === resetTokenHash) || null;
    },
    async clearExpiredPasswordResetToken({ id, resetTokenHash, now }) {
      const current = [...resetSessions.values()].find((candidate) => candidate.id === id);
      if (!current || current.resetTokenHash !== resetTokenHash || current.resetTokenExpiresAt > now) return { count: 0 };
      Object.assign(current, { resetTokenHash: null, resetTokenExpiresAt: null });
      return { count: 1 };
    },
    async consumePasswordResetToken({ id, userId, resetTokenHash, now, passwordHash }) {
      const session = resetSessions.get(userId);
      if (!session || session.id !== id || session.resetTokenHash !== resetTokenHash
          || !session.resetTokenExpiresAt || session.resetTokenExpiresAt <= now) return false;
      const user = [...users.values()].find((candidate) => candidate.id === userId);
      if (!user) return false;
      resetSessions.delete(userId);
      Object.assign(user, {
        password: passwordHash,
        passwordResetToken: null,
        passwordResetExpires: null,
        failedLoginAttempts: 0,
        lastFailedLoginAt: null,
        loginDelayedUntil: null,
        tokenVersion: (user.tokenVersion ?? 0) + 1,
      });
      return true;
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
    async sendPasswordResetOtp(message) {
      sentCodes.push({ email: message.email, otp: message.otp });
    },
  },
};

process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';
const tokenPath = require.resolve('../src/modules/auth/auth.tokens');
const tokens = require(tokenPath);
tokens.generateOtp = () => String(nextOtp++).padStart(6, '0');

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
    let token = jar.get('gq_csrf');
    if (token) return token;
    const response = await fetch(`${baseUrl}/api/auth/csrf-token`);
    applySetCookies(jar, response.headers.getSetCookie());
    token = jar.get('gq_csrf');
    return token;
  }

  return {
    jar,
    async post(path, body) {
      const csrfToken = await ensureCsrf();
      const response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-csrf-token': csrfToken,
          cookie: formatCookieHeader(jar),
        },
        body: JSON.stringify(body),
      });
      applySetCookies(jar, response.headers.getSetCookie());
      return { status: response.status, body: await response.json() };
    },
    async get(path, customCookie) {
      const response = await fetch(`${baseUrl}${path}`, {
        headers: { cookie: customCookie ?? formatCookieHeader(jar) },
      });
      applySetCookies(jar, response.headers.getSetCookie());
      return { status: response.status, body: await response.json() };
    },
  };
}

test('password reset OTP, resend, authorization, one-time password change, and login flow', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const client = createClient(baseUrl);
  const victimClient = createClient(baseUrl);
  const originalPassword = 'OriginalPassword1!';
  const user = {
    id: 'user-reset',
    name: 'Reset User',
    email: 'reset@example.com',
    password: await bcrypt.hash(originalPassword, 4),
    isEmailVerified: true,
    tokenVersion: 0,
    passwordResetToken: 'legacy-token',
    passwordResetExpires: new Date(Date.now() + 60_000),
  };
  users.set(user.email, user);
  const victimPassword = await bcrypt.hash('VictimPassword1!', 4);
  const victim = { id: 'user-victim', name: 'Other User', email: 'other@example.com', password: victimPassword, isEmailVerified: true, tokenVersion: 0 };
  users.set(victim.email, victim);
  const limitedUser = {
    id: 'user-limited',
    name: 'Limited User',
    email: 'limited-reset@example.com',
    password: await bcrypt.hash('OriginalPassword1!', 4),
    isEmailVerified: true,
    tokenVersion: 0,
  };
  users.set(limitedUser.email, limitedUser);

  const invalidEmail = await client.post('/api/auth/forgot-password', { email: 'not-an-email' });
  assert.equal(invalidEmail.status, 400);
  assert.equal(invalidEmail.body.error.code, 'VALIDATION_ERROR');

  const unknown = await client.post('/api/auth/forgot-password', { email: 'missing@example.com' });
  assert.equal(unknown.status, 200);
  assert.match(unknown.body.data.message, /If an account exists/i);
  assert.equal(sentCodes.length, 0);
  const unknownCodeCheck = await client.post('/api/auth/verify-reset-otp', {
    email: 'missing@example.com',
    otp: '123456',
  });
  assert.equal(unknownCodeCheck.status, 400);
  assert.equal(unknownCodeCheck.body.error.code, 'RESET_OTP_INVALID');

  const requested = await client.post('/api/auth/forgot-password', { email: user.email });
  assert.equal(requested.status, 200);
  assert.equal(requested.body.data.message, unknown.body.data.message);
  assert.equal(JSON.stringify(requested.body).includes(sentCodes[0].otp), false);
  const session = resetSessions.get(user.id);
  assert.notEqual(session.otpHash, sentCodes[0].otp);
  assert.ok(session.otpExpiresAt > new Date());

  const suppressed = await client.post('/api/auth/resend-reset-otp', { email: user.email });
  assert.equal(suppressed.status, 200);
  assert.equal(suppressed.body.data.message, requested.body.data.message);
  assert.equal(sentCodes.length, 1);

  const incorrect = await client.post('/api/auth/verify-reset-otp', { email: user.email, otp: '000000' });
  assert.equal(incorrect.status, 400);
  assert.equal(incorrect.body.error.code, 'RESET_OTP_INVALID');
  assert.equal(incorrect.body.error.message, unknownCodeCheck.body.error.message);
  assert.equal(session.otpAttempts, 1);

  session.lastSentAt = new Date(Date.now() - 61_000);
  const resent = await client.post('/api/auth/resend-reset-otp', { email: user.email });
  assert.equal(resent.status, 200);
  assert.equal(sentCodes.length, 2);
  assert.equal(session.otpAttempts, 0);
  session.otpExpiresAt = new Date(Date.now() - 1);
  const expired = await client.post('/api/auth/verify-reset-otp', { email: user.email, otp: sentCodes.at(-1).otp });
  assert.equal(expired.status, 400);
  assert.equal(expired.body.error.code, 'RESET_OTP_INVALID');
  assert.match(expired.body.error.message, /invalid or has expired/i);
  assert.equal(session.otpHash, null);

  for (let resend = 0; resend < 3; resend += 1) {
    session.lastSentAt = new Date(Date.now() - 61_000);
    const response = await client.post('/api/auth/resend-reset-otp', { email: user.email });
    assert.equal(response.status, 200);
  }
  assert.equal(session.resends, 4);
  session.lastSentAt = new Date(Date.now() - 61_000);
  const fifthResend = await client.post('/api/auth/resend-reset-otp', { email: user.email });
  assert.equal(fifthResend.status, 200);
  assert.equal(session.resends, 5);
  const sentAfterMaximum = sentCodes.length;
  session.lastSentAt = new Date(Date.now() - 61_000);
  const overResendLimit = await client.post('/api/auth/resend-reset-otp', { email: user.email });
  assert.equal(overResendLimit.status, 200);
  assert.equal(sentCodes.length, sentAfterMaximum);

  const code = sentCodes.at(-1).otp;
  const verified = await client.post('/api/auth/verify-reset-otp', { email: user.email, otp: code });
  assert.equal(verified.status, 200);
  const resetToken = verified.body.data.resetAuthorizationToken;
  assert.ok(resetToken);
  assert.equal(JSON.stringify(verified.body).includes(session.resetTokenHash), false);
  assert.equal(session.otpHash, null);

  const reusedOtp = await client.post('/api/auth/verify-reset-otp', { email: user.email, otp: code });
  assert.equal(reusedOtp.status, 400);
  const invalidAuthorization = await client.post('/api/auth/reset-password', {
    resetToken: 'x'.repeat(43), password: 'NewPassword2!',
  });
  assert.equal(invalidAuthorization.status, 401);
  const weakPassword = await client.post('/api/auth/reset-password', {
    resetToken, password: 'weakpassword',
  });
  assert.equal(weakPassword.status, 400);

  const preResetLogin = await client.post('/api/auth/login', { email: user.email, password: originalPassword });
  assert.equal(preResetLogin.status, 200);
  assert.equal(preResetLogin.body.data.token, undefined);
  const preResetCookie = `gq_session=${encodeURIComponent(client.jar.get('gq_session'))}`;
  assert.equal((await client.get('/api/auth/me', preResetCookie)).status, 200);

  const victimLogin = await victimClient.post('/api/auth/login', { email: victim.email, password: 'VictimPassword1!' });
  assert.equal(victimLogin.status, 200);
  assert.equal((await victimClient.get('/api/auth/me')).status, 200);

  user.failedLoginAttempts = 6;
  user.lastFailedLoginAt = new Date();
  user.loginDelayedUntil = new Date(Date.now() + 30_000);
  const reset = await client.post('/api/auth/reset-password', {
    resetToken,
    password: 'NewPassword2!',
    email: victim.email,
  });
  assert.equal(reset.status, 200);
  assert.equal(await bcrypt.compare('NewPassword2!', user.password), true);
  assert.equal(await bcrypt.compare(originalPassword, user.password), false);
  assert.equal(user.passwordResetToken, null);
  assert.equal(user.failedLoginAttempts, 0);
  assert.equal(user.lastFailedLoginAt, null);
  assert.equal(user.loginDelayedUntil, null);
  assert.equal(user.tokenVersion, 1);
  assert.equal(resetSessions.has(user.id), false);
  assert.equal(victim.password, victimPassword);

  const revokedAfterReset = await client.get('/api/auth/me', preResetCookie);
  assert.equal(revokedAfterReset.status, 401);
  assert.equal(revokedAfterReset.body.error.code, 'INVALID_TOKEN');
  assert.equal((await victimClient.get('/api/auth/me')).status, 200);

  const reusedToken = await client.post('/api/auth/reset-password', {
    resetToken, password: 'AnotherPassword3!',
  });
  assert.equal(reusedToken.status, 401);

  const oldLogin = await client.post('/api/auth/login', { email: user.email, password: originalPassword });
  assert.equal(oldLogin.status, 401);
  const newLogin = await client.post('/api/auth/login', { email: user.email, password: 'NewPassword2!' });
  assert.equal(newLogin.status, 200);
  assert.equal((await client.get('/api/auth/me')).status, 200);

  await client.post('/api/auth/forgot-password', { email: limitedUser.email });
  const limitedSession = resetSessions.get(limitedUser.id);
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const incorrectCode = await client.post('/api/auth/verify-reset-otp', {
      email: limitedUser.email,
      otp: '999999',
    });
    assert.equal(incorrectCode.status, 400);
    assert.equal(incorrectCode.body.error.code, 'RESET_OTP_INVALID');
  }
  assert.equal(limitedSession.otpAttempts, 5);
  assert.equal(limitedSession.otpHash, null);

  for (let request = 0; request < 6; request += 1) {
    const response = await client.post('/api/auth/forgot-password', { email: `unknown-${request}@example.com` });
    assert.equal(response.status, 200);
    assert.equal(response.body.data.message, unknown.body.data.message);
  }
  const rateLimited = await client.post('/api/auth/forgot-password', { email: 'another-missing@example.com' });
  assert.equal(rateLimited.status, 429);
  assert.equal(rateLimited.body.error.code, 'PASSWORD_RESET_RATE_LIMITED');
});
