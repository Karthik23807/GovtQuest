const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const bcrypt = require('bcrypt');

const users = new Map();
const sentCodes = [];
let nextId = 1;
let nextCode = 200001;
let onBeforeVerificationWrite = null;
let onBeforeResendWrite = null;

function sameTime(left, right) {
  return (left?.getTime?.() ?? null) === (right?.getTime?.() ?? null);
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
      const user = users.get(email);
      return user ? { ...user } : null;
    },
    async findUserById(id) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      return user ? { ...user } : null;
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
          || !sameTime(user.lastFailedLoginAt, expectedLastFailedLoginAt)) {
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
      return { ...user };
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
      Object.assign(user, data, { updatedAt: new Date() });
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
      if (onBeforeVerificationWrite) {
        const hook = onBeforeVerificationWrite;
        onBeforeVerificationWrite = null;
        await hook();
      }
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user || user.isEmailVerified
          || user.password !== password
          || user.emailVerificationOtp !== emailVerificationOtp
          || user.emailVerificationAttempts !== emailVerificationAttempts
          || !user.emailVerificationExpiresAt || user.emailVerificationExpiresAt <= now) {
        return false;
      }
      Object.assign(user, data, { updatedAt: new Date() });
      return true;
    },
    async updateEmailVerificationResendIfCurrent({
      id,
      password,
      emailVerificationLastSentAt,
      emailVerificationResends,
      data,
    }) {
      if (onBeforeResendWrite) {
        const hook = onBeforeResendWrite;
        onBeforeResendWrite = null;
        await hook();
      }
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user || user.isEmailVerified
          || user.password !== password
          || !sameTime(user.emailVerificationLastSentAt, emailVerificationLastSentAt)
          || user.emailVerificationResends !== emailVerificationResends) {
        return false;
      }
      Object.assign(user, data, { updatedAt: new Date() });
      return true;
    },
    async rollbackEmailVerificationSendIfCurrent({
      id,
      password,
      expectedLastSentAt,
      data,
    }) {
      const user = [...users.values()].find((candidate) => candidate.id === id);
      if (!user || user.isEmailVerified
          || user.password !== password
          || !sameTime(user.emailVerificationLastSentAt, expectedLastSentAt)) {
        return false;
      }
      Object.assign(user, data);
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
    async sendVerificationEmail(message) {
      sentCodes.push({ email: message.email, otp: message.otp });
    },
    async sendPasswordResetOtp() {},
    async sendContactNotification() {},
  },
};

process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';
const tokenPath = require.resolve('../src/modules/auth/auth.tokens');
const tokens = require(tokenPath);
tokens.generateOtp = () => String(nextCode++).padStart(6, '0');

const app = require('../src/app');

function createClient(baseUrl, clientIp) {
  let csrfToken = '';

  async function ensureCsrf() {
    if (csrfToken) return csrfToken;
    const response = await fetch(`${baseUrl}/api/auth/csrf-token`, {
      headers: { 'x-forwarded-for': clientIp },
    });
    for (const raw of response.headers.getSetCookie()) {
      const [pair] = raw.split(';');
      const [name, value] = pair.split('=');
      if (name?.trim() === 'gq_csrf') {
        csrfToken = decodeURIComponent(value.trim());
      }
    }
    return csrfToken;
  }

  return {
    async post(path, body) {
      const token = await ensureCsrf();
      const response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': clientIp,
          'x-csrf-token': token,
          cookie: `gq_csrf=${encodeURIComponent(token)}`,
        },
        body: JSON.stringify(body),
      });
      return { status: response.status, body: await response.json() };
    },
  };
}

test('signup reclaim, password-bound verification/resend, concurrency races, and owner recovery', async (t) => {
  const proxyApp = app.createApp({ trustProxy: '1' });
  const server = proxyApp.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  let ipCounter = 1;
  const nextClient = () => createClient(baseUrl, `203.0.113.${ipCounter++}`);

  // 1. New email signup succeeds and verifies with matching password.
  {
    const client = nextClient();
    const signup = await client.post('/api/auth/signup', {
      name: 'Fresh User',
      email: 'fresh@example.com',
      password: 'FreshPassword1!',
    });
    assert.equal(signup.status, 201);
    const otp = sentCodes.at(-1).otp;

    const verified = await client.post('/api/auth/verify-email', {
      email: 'fresh@example.com',
      otp,
      password: 'FreshPassword1!',
    });
    assert.equal(verified.status, 200);
    assert.equal(users.get('fresh@example.com').isEmailVerified, true);

    // 2. Verified email returns 409 EMAIL_ALREADY_REGISTERED and is never modified.
    const beforeSnapshot = { ...users.get('fresh@example.com') };
    const duplicateVerified = await client.post('/api/auth/signup', {
      name: 'Attacker Name',
      email: 'fresh@example.com',
      password: 'OtherPassword1!',
    });
    assert.equal(duplicateVerified.status, 409);
    assert.equal(duplicateVerified.body.error.code, 'EMAIL_ALREADY_REGISTERED');
    assert.equal(users.get('fresh@example.com').name, beforeSnapshot.name);
    assert.equal(users.get('fresh@example.com').password, beforeSnapshot.password);
    assert.equal(users.get('fresh@example.com').isEmailVerified, true);
  }

  // 3. Unverified email with still-valid OTP returns 409 without overwriting anything.
  {
    const client = nextClient();
    await client.post('/api/auth/signup', {
      name: 'Active Pending',
      email: 'active-pending@example.com',
      password: 'ActivePassword1!',
    });
    const activeSnapshot = { ...users.get('active-pending@example.com') };
    const activeOtp = sentCodes.at(-1).otp;

    const overwriteAttempt = await client.post('/api/auth/signup', {
      name: 'Hijack Name',
      email: 'active-pending@example.com',
      password: 'HijackPassword1!',
    });
    assert.equal(overwriteAttempt.status, 409);
    assert.equal(overwriteAttempt.body.error.code, 'EMAIL_ALREADY_REGISTERED');
    assert.equal(users.get('active-pending@example.com').name, 'Active Pending');
    assert.equal(users.get('active-pending@example.com').password, activeSnapshot.password);

    // Original owner can still verify with original password & OTP.
    const verifyActive = await client.post('/api/auth/verify-email', {
      email: 'active-pending@example.com',
      otp: activeOtp,
      password: 'ActivePassword1!',
    });
    assert.equal(verifyActive.status, 200);
  }

  // 4. Unverified email with expired OTP can be reclaimed; cooldown & resend limits are respected.
  {
    const client = nextClient();
    await client.post('/api/auth/signup', {
      name: 'Original Name',
      email: 'reclaim@example.com',
      password: 'OriginalPassword1!',
    });
    const oldOtp = sentCodes.at(-1).otp;
    const record = users.get('reclaim@example.com');
    record.emailVerificationAttempts = 3;

    // Even if OTP expired, reclaiming inside the 60s resend cooldown is rejected with 429.
    record.emailVerificationExpiresAt = new Date(Date.now() - 1000);
    const insideCooldown = await client.post('/api/auth/signup', {
      name: 'Cooldown Test',
      email: 'reclaim@example.com',
      password: 'NewPassword1!',
    });
    assert.equal(insideCooldown.status, 429);
    assert.equal(insideCooldown.body.error.code, 'OTP_RESEND_COOLDOWN');
    assert.equal(record.name, 'Original Name');

    // Past cooldown, reclaim succeeds, replaces details/password, clears delay state, invalidates old OTP.
    record.failedLoginAttempts = 5;
    record.lastFailedLoginAt = new Date();
    record.loginDelayedUntil = new Date(Date.now() + 30_000);
    record.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
    const reclaimed = await client.post('/api/auth/signup', {
      name: 'Reclaimed Name',
      email: 'reclaim@example.com',
      password: 'NewPassword1!',
    });
    assert.equal(reclaimed.status, 201);
    const newOtp = sentCodes.at(-1).otp;
    assert.notEqual(newOtp, oldOtp);
    assert.equal(record.name, 'Reclaimed Name');
    assert.equal(record.emailVerificationAttempts, 0);
    assert.equal(record.emailVerificationResends, 1);
    assert.equal(record.failedLoginAttempts, 0);
    assert.equal(record.lastFailedLoginAt, null);
    assert.equal(record.loginDelayedUntil, null);
    assert.equal(await bcrypt.compare('NewPassword1!', record.password), true);
    assert.equal(await bcrypt.compare('OriginalPassword1!', record.password), false);

    // Old OTP fails even with new password.
    const oldOtpCheck = await client.post('/api/auth/verify-email', {
      email: 'reclaim@example.com',
      otp: oldOtp,
      password: 'NewPassword1!',
    });
    assert.equal(oldOtpCheck.status, 400);
    assert.equal(oldOtpCheck.body.error.code, 'INVALID_OTP');

    // Resend limit still applies across reclaims inside the 1-hour window.
    record.emailVerificationExpiresAt = new Date(Date.now() - 1000);
    record.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
    record.emailVerificationResends = 5;
    const overResendCap = await client.post('/api/auth/signup', {
      name: 'Over Limit',
      email: 'reclaim@example.com',
      password: 'ThirdPassword1!',
    });
    assert.equal(overResendCap.status, 429);
    assert.equal(overResendCap.body.error.code, 'OTP_RESEND_LIMIT');
    assert.equal(record.name, 'Reclaimed Name');

    // New password + new OTP verifies and logs in cleanly.
    record.emailVerificationExpiresAt = new Date(Date.now() + 5 * 60_000);
    const verifyReclaimed = await client.post('/api/auth/verify-email', {
      email: 'reclaim@example.com',
      otp: newOtp,
      password: 'NewPassword1!',
    });
    assert.equal(verifyReclaimed.status, 200);

    const oldLogin = await client.post('/api/auth/login', {
      email: 'reclaim@example.com',
      password: 'OriginalPassword1!',
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await client.post('/api/auth/login', {
      email: 'reclaim@example.com',
      password: 'NewPassword1!',
    });
    assert.equal(newLogin.status, 200);
  }

  // 5. Two concurrent signups: both for new email and for reclaiming an expired account.
  {
    const c1 = nextClient();
    const c2 = nextClient();
    const [r1, r2] = await Promise.all([
      c1.post('/api/auth/signup', {
        name: 'Race New One',
        email: 'race-new@example.com',
        password: 'RaceOnePassword1!',
      }),
      c2.post('/api/auth/signup', {
        name: 'Race New Two',
        email: 'race-new@example.com',
        password: 'RaceTwoPassword1!',
      }),
    ]);
    assert.deepEqual([r1.status, r2.status].sort(), [201, 409]);

    // Concurrent reclaim of an expired unverified account.
    const setupClient = nextClient();
    await setupClient.post('/api/auth/signup', {
      name: 'Stale User',
      email: 'race-reclaim@example.com',
      password: 'StalePassword1!',
    });
    const raceRecord = users.get('race-reclaim@example.com');
    raceRecord.emailVerificationExpiresAt = new Date(Date.now() - 1000);
    raceRecord.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
    const sentBefore = sentCodes.length;

    const rc1 = nextClient();
    const rc2 = nextClient();
    const [rr1, rr2] = await Promise.all([
      rc1.post('/api/auth/signup', {
        name: 'Winner Candidate A',
        email: 'race-reclaim@example.com',
        password: 'WinnerAPassword1!',
      }),
      rc2.post('/api/auth/signup', {
        name: 'Winner Candidate B',
        email: 'race-reclaim@example.com',
        password: 'WinnerBPassword1!',
      }),
    ]);
    assert.deepEqual([rr1.status, rr2.status].sort(), [201, 409]);
    assert.equal(sentCodes.length - sentBefore, 1);
  }

  // 6. Takeover scenario & owner recovery by signing up again.
  {
    const ownerClient = nextClient();
    const attackerClient = nextClient();

    // Owner signs up first, lets OTP expire.
    await ownerClient.post('/api/auth/signup', {
      name: 'Real Owner',
      email: 'owner@example.com',
      password: 'OwnerPassword1!',
    });
    const ownerRecord = users.get('owner@example.com');
    ownerRecord.emailVerificationExpiresAt = new Date(Date.now() - 1000);
    ownerRecord.emailVerificationLastSentAt = new Date(Date.now() - 61_000);

    // Attacker reclaims with attacker password.
    const attackerReclaim = await attackerClient.post('/api/auth/signup', {
      name: 'Attacker',
      email: 'owner@example.com',
      password: 'AttackerPassword1!',
    });
    assert.equal(attackerReclaim.status, 201);
    const attackerOtp = sentCodes.at(-1).otp;
    const sentAfterReclaim = sentCodes.length;

    // Owner tries "Resend OTP" with owner password -> generic 200, NO email sent, NO expiresAt.
    ownerRecord.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
    const ownerResend = await ownerClient.post('/api/auth/resend-otp', {
      email: 'owner@example.com',
      password: 'OwnerPassword1!',
    });
    assert.equal(ownerResend.status, 200);
    assert.match(ownerResend.body.data.message, /check your password/i);
    assert.equal(ownerResend.body.data.expiresAt, undefined);
    assert.equal(sentCodes.length, sentAfterReclaim);

    // Owner tries verifying attacker's OTP with owner password -> rejected, account stays unverified.
    const ownerVerify = await ownerClient.post('/api/auth/verify-email', {
      email: 'owner@example.com',
      otp: attackerOtp,
      password: 'OwnerPassword1!',
    });
    assert.equal(ownerVerify.status, 400);
    assert.equal(ownerVerify.body.error.code, 'INVALID_VERIFICATION');
    assert.equal(ownerRecord.isEmailVerified, false);

    // Owner recovers by waiting for attacker's OTP to expire and signing up again.
    ownerRecord.emailVerificationExpiresAt = new Date(Date.now() - 1000);
    ownerRecord.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
    const ownerRecovery = await ownerClient.post('/api/auth/signup', {
      name: 'Real Owner',
      email: 'owner@example.com',
      password: 'OwnerPassword1!',
    });
    assert.equal(ownerRecovery.status, 201);
    const recoveryOtp = sentCodes.at(-1).otp;

    const ownerVerifyRecovered = await ownerClient.post('/api/auth/verify-email', {
      email: 'owner@example.com',
      otp: recoveryOtp,
      password: 'OwnerPassword1!',
    });
    assert.equal(ownerVerifyRecovered.status, 200);
    assert.equal(ownerRecord.isEmailVerified, true);

    assert.equal((await ownerClient.post('/api/auth/login', {
      email: 'owner@example.com',
      password: 'OwnerPassword1!',
    })).status, 200);

    assert.equal((await attackerClient.post('/api/auth/login', {
      email: 'owner@example.com',
      password: 'AttackerPassword1!',
    })).status, 401);
  }

  // 7. Wrong-password / unknown / verified indistinguishability + no state leak unless password matches.
  {
    const client = nextClient();
    await client.post('/api/auth/signup', {
      name: 'Oracle Check',
      email: 'oracle@example.com',
      password: 'OraclePassword1!',
    });
    const oracleOtp = sentCodes.at(-1).otp;
    const oracleRecord = users.get('oracle@example.com');

    // Expire OTP and trigger wrong-password verify -> must NOT reveal OTP_EXPIRED or clear OTP.
    oracleRecord.emailVerificationExpiresAt = new Date(Date.now() - 1000);
    const wrongPwExpiredVerify = await client.post('/api/auth/verify-email', {
      email: 'oracle@example.com',
      otp: oracleOtp,
      password: 'WrongPassword1!',
    });
    const unknownVerify = await client.post('/api/auth/verify-email', {
      email: 'does-not-exist@example.com',
      otp: oracleOtp,
      password: 'WrongPassword1!',
    });
    const verifiedVerify = await client.post('/api/auth/verify-email', {
      email: 'fresh@example.com',
      otp: oracleOtp,
      password: 'FreshPassword1!',
    });

    assert.equal(wrongPwExpiredVerify.status, 400);
    assert.deepEqual(wrongPwExpiredVerify.body, unknownVerify.body);
    assert.deepEqual(wrongPwExpiredVerify.body, verifiedVerify.body);
    assert.equal(wrongPwExpiredVerify.body.error.code, 'INVALID_VERIFICATION');
    assert.notEqual(oracleRecord.emailVerificationOtp, null);

    // Wrong password on resend-otp while inside cooldown must NOT reveal OTP_RESEND_COOLDOWN.
    const wrongPwCooldownResend = await client.post('/api/auth/resend-otp', {
      email: 'oracle@example.com',
      password: 'WrongPassword1!',
    });
    const unknownResend = await client.post('/api/auth/resend-otp', {
      email: 'does-not-exist@example.com',
      password: 'WrongPassword1!',
    });
    const verifiedResend = await client.post('/api/auth/resend-otp', {
      email: 'fresh@example.com',
      password: 'FreshPassword1!',
    });
    assert.equal(wrongPwCooldownResend.status, 200);
    assert.deepEqual(wrongPwCooldownResend.body, unknownResend.body);
    assert.deepEqual(wrongPwCooldownResend.body, verifiedResend.body);
    assert.equal(wrongPwCooldownResend.body.data.expiresAt, undefined);

    // Active OTP: 5 wrong-password verify attempts consume attempts silently (always INVALID_VERIFICATION),
    // locking the OTP so the real owner gets OTP_ATTEMPTS_EXCEEDED and must resend.
    oracleRecord.emailVerificationExpiresAt = new Date(Date.now() + 5 * 60_000);
    for (let i = 0; i < 5; i += 1) {
      const attempt = await nextClient().post('/api/auth/verify-email', {
        email: 'oracle@example.com',
        otp: oracleOtp,
        password: 'WrongPassword1!',
      });
      assert.equal(attempt.status, 400);
      assert.equal(attempt.body.error.code, 'INVALID_VERIFICATION');
    }
    const ownerAfterExhausted = await client.post('/api/auth/verify-email', {
      email: 'oracle@example.com',
      otp: oracleOtp,
      password: 'OraclePassword1!',
    });
    assert.equal(ownerAfterExhausted.status, 429);
    assert.equal(ownerAfterExhausted.body.error.code, 'OTP_ATTEMPTS_EXCEEDED');
  }

  // 8. Race case A: stale verify-email vs concurrent signup reclaim.
  {
    const staleClient = nextClient();
    const reclaimClient = nextClient();
    await staleClient.post('/api/auth/signup', {
      name: 'Race Verify Old',
      email: 'race-verify@example.com',
      password: 'OldVerifyPassword1!',
    });
    const oldOtp = sentCodes.at(-1).otp;
    const raceUser = users.get('race-verify@example.com');

    // Simulate the OTP expiring and another signup reclaiming right before verify-email commits.
    onBeforeVerificationWrite = async () => {
      raceUser.emailVerificationExpiresAt = new Date(Date.now() - 1000);
      raceUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
      const reclaimRes = await reclaimClient.post('/api/auth/signup', {
        name: 'Race Verify Reclaimer',
        email: 'race-verify@example.com',
        password: 'NewVerifyPassword1!',
      });
      assert.equal(reclaimRes.status, 201);
    };

    const staleVerify = await staleClient.post('/api/auth/verify-email', {
      email: 'race-verify@example.com',
      otp: oldOtp,
      password: 'OldVerifyPassword1!',
    });
    assert.equal(staleVerify.status, 400);
    assert.equal(staleVerify.body.error.code, 'INVALID_VERIFICATION');
    assert.equal(raceUser.isEmailVerified, false);
    assert.equal(raceUser.name, 'Race Verify Reclaimer');
    assert.equal(await bcrypt.compare('NewVerifyPassword1!', raceUser.password), true);
  }

  // 9. Race case B: stale resend-otp vs concurrent signup reclaim.
  {
    const staleClient = nextClient();
    const reclaimClient = nextClient();
    await staleClient.post('/api/auth/signup', {
      name: 'Race Resend Old',
      email: 'race-resend@example.com',
      password: 'OldResendPassword1!',
    });
    const raceUser = users.get('race-resend@example.com');
    raceUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);

    onBeforeResendWrite = async () => {
      raceUser.emailVerificationExpiresAt = new Date(Date.now() - 1000);
      raceUser.emailVerificationLastSentAt = new Date(Date.now() - 61_000);
      const reclaimRes = await reclaimClient.post('/api/auth/signup', {
        name: 'Race Resend Reclaimer',
        email: 'race-resend@example.com',
        password: 'NewResendPassword1!',
      });
      assert.equal(reclaimRes.status, 201);
    };

    const sentBeforeStaleResend = sentCodes.length;
    const staleResend = await staleClient.post('/api/auth/resend-otp', {
      email: 'race-resend@example.com',
      password: 'OldResendPassword1!',
    });
    assert.equal(staleResend.status, 200);
    assert.equal(staleResend.body.data.expiresAt, undefined);
    // Only the reclaimer's email was sent (triggered inside hook); stale resend sent 0 emails.
    assert.equal(sentCodes.length, sentBeforeStaleResend + 1);
    assert.equal(raceUser.name, 'Race Resend Reclaimer');
    assert.equal(await bcrypt.compare('NewResendPassword1!', raceUser.password), true);
  }
});
