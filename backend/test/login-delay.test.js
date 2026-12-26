const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const bcrypt = require('bcrypt');

const usersById = new Map();
const usersByEmail = new Map();
let dbReadCount = 0;
let dbWriteCount = 0;
let beforeUpdateHook = null;
let forceCasLostRemaining = 0;

function matchesWhere(user, where) {
  for (const [key, expected] of Object.entries(where)) {
    const actual = user[key];
    if (expected instanceof Date) {
      if (!(actual instanceof Date) || actual.getTime() !== expected.getTime()) return false;
    } else if (actual !== expected) {
      return false;
    }
  }
  return true;
}

const prismaPath = require.resolve('../src/database/prisma');
require.cache[prismaPath] = {
  id: prismaPath,
  filename: prismaPath,
  loaded: true,
  exports: {
    user: {
      async findUnique({ where, select }) {
        dbReadCount += 1;
        let user = null;
        if (where.email !== undefined) user = usersByEmail.get(where.email) || null;
        else if (where.id !== undefined) user = usersById.get(where.id) || null;
        if (!user) return null;
        if (!select) return { ...user };
        const picked = {};
        for (const key of Object.keys(select)) {
          if (select[key]) picked[key] = user[key];
        }
        return picked;
      },
      async updateMany({ where, data }) {
        if (beforeUpdateHook) {
          const hook = beforeUpdateHook;
          beforeUpdateHook = null;
          await hook();
        }
        dbWriteCount += 1;
        if (forceCasLostRemaining > 0) {
          forceCasLostRemaining -= 1;
          return { count: 0 };
        }
        let count = 0;
        for (const user of usersById.values()) {
          if (matchesWhere(user, where)) {
            Object.assign(user, data);
            count += 1;
          }
        }
        return { count };
      },
    },
  },
};

process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';

const repository = require('../src/modules/auth/auth.repository');
const authService = require('../src/modules/auth/auth.service');
const constants = require('../src/modules/auth/auth.constants');
const app = require('../src/app');

function seedVerifiedUser({ id, email, passwordHash }) {
  const user = {
    id,
    name: 'Test User',
    email,
    password: passwordHash,
    isEmailVerified: true,
    tokenVersion: 0,
    failedLoginAttempts: 0,
    lastFailedLoginAt: null,
    loginDelayedUntil: null,
  };
  usersById.set(id, user);
  usersByEmail.set(email, user);
  return user;
}

test('progressive login delay caps at 60s, returns identical 401 as unknown email, does not extend on active delay, and recovers after expiry', async () => {
  usersById.clear();
  usersByEmail.clear();

  const passwordHash = await bcrypt.hash('CorrectHorse1!', 4);
  const user = seedVerifiedUser({ id: 'u-prog', email: 'prog@example.com', passwordHash });

  // Verify progressive backoff schedule: 3 free attempts, then 2s, 4s, 8s, 16s, 32s, capped at 60s.
  const expectedDelays = [0, 0, 0, 2_000, 4_000, 8_000, 16_000, 32_000, 60_000, 60_000, 60_000];
  let clock = 1_700_000_000_000;

  for (let i = 0; i < expectedDelays.length; i += 1) {
    const res = await repository.reserveLoginAttempt(user.email, {
      now: new Date(clock),
      freeAttempts: constants.LOGIN_FREE_ATTEMPTS,
      baseDelayMs: constants.LOGIN_BASE_DELAY_MS,
      maxDelayMs: constants.LOGIN_MAX_DELAY_MS,
      failureWindowMs: constants.LOGIN_FAILURE_WINDOW_MS,
    });
    assert.equal(res.status, 'RESERVED');
    assert.equal(user.failedLoginAttempts, i + 1);
    if (expectedDelays[i] === 0) {
      assert.equal(user.loginDelayedUntil, null);
      clock += 100;
    } else {
      assert.equal(user.loginDelayedUntil.getTime() - clock, expectedDelays[i]);
      // Repeated attempt BEFORE delay expires must return DELAYED and NOT extend loginDelayedUntil.
      const beforeExpiry = user.loginDelayedUntil.getTime();
      const blocked = await repository.reserveLoginAttempt(user.email, {
        now: new Date(clock + 500),
        freeAttempts: constants.LOGIN_FREE_ATTEMPTS,
        baseDelayMs: constants.LOGIN_BASE_DELAY_MS,
        maxDelayMs: constants.LOGIN_MAX_DELAY_MS,
        failureWindowMs: constants.LOGIN_FAILURE_WINDOW_MS,
      });
      assert.equal(blocked.status, 'DELAYED');
      assert.equal(user.failedLoginAttempts, i + 1);
      assert.equal(user.loginDelayedUntil.getTime(), beforeExpiry);

      // Advance past the delay so the next attempt can proceed (not a hard lockout).
      clock = beforeExpiry + 1;
    }
  }

  // Quiet window resets stale streak back to 0 -> 1.
  clock += constants.LOGIN_FAILURE_WINDOW_MS + 1000;
  const resetAfterQuiet = await repository.reserveLoginAttempt(user.email, {
    now: new Date(clock),
    freeAttempts: constants.LOGIN_FREE_ATTEMPTS,
    baseDelayMs: constants.LOGIN_BASE_DELAY_MS,
    maxDelayMs: constants.LOGIN_MAX_DELAY_MS,
    failureWindowMs: constants.LOGIN_FAILURE_WINDOW_MS,
  });
  assert.equal(resetAfterQuiet.status, 'RESERVED');
  assert.equal(user.failedLoginAttempts, 1);
  assert.equal(user.loginDelayedUntil, null);
});

test('HTTP login enforces progressive delay with identical error for existing and unknown emails, recovers after expiry, and preserves timing check', async (t) => {
  usersById.clear();
  usersByEmail.clear();

  const passwordHash = await bcrypt.hash('CorrectHorse1!', 4);
  const user = seedVerifiedUser({ id: 'u-http', email: 'http-delay@example.com', passwordHash });

  const proxyApp = app.createApp({ trustProxy: '1' });
  const server = proxyApp.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const csrfRes = await fetch(`${baseUrl}/api/auth/csrf-token`);
  const csrfCookie = csrfRes.headers.getSetCookie()[0].split(';')[0].split('=')[1];
  const decodedCsrf = decodeURIComponent(csrfCookie);

  let ipCounter = 10;
  async function postLogin(email, password) {
    const ip = `198.51.100.${ipCounter++}`;
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': ip,
        'x-csrf-token': decodedCsrf,
        cookie: `gq_csrf=${csrfCookie}`,
      },
      body: JSON.stringify({ email, password }),
    });
    return { status: response.status, body: await response.json() };
  }

  // Unknown email baseline (also record DB reads/writes).
  dbReadCount = 0;
  dbWriteCount = 0;
  const unknownRes = await postLogin('nobody@example.com', 'WrongPassword1!');
  assert.equal(unknownRes.status, 401);
  assert.equal(dbReadCount, 1);
  assert.equal(dbWriteCount, 0);

  // First 4 failed attempts on existing user (3 free + 4th triggers 2s delay).
  dbReadCount = 0;
  dbWriteCount = 0;
  const firstExistingFail = await postLogin(user.email, 'WrongPassword1!');
  assert.equal(firstExistingFail.status, 401);
  assert.deepEqual(firstExistingFail.body, unknownRes.body);
  assert.equal(dbReadCount, 1);
  assert.equal(dbWriteCount, 1);

  for (let i = 2; i <= 4; i += 1) {
    const res = await postLogin(user.email, 'WrongPassword1!');
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, unknownRes.body);
  }
  assert.equal(user.failedLoginAttempts, 4);
  assert.ok(user.loginDelayedUntil > new Date());

  // During active delay: even the CORRECT password is rejected with the exact same 401 as unknown email,
  // and loginDelayedUntil is NOT extended.
  const delayBefore = user.loginDelayedUntil.getTime();
  const delayedCorrect = await postLogin(user.email, 'CorrectHorse1!');
  assert.equal(delayedCorrect.status, 401);
  assert.deepEqual(delayedCorrect.body, unknownRes.body);
  assert.equal(user.failedLoginAttempts, 4);
  assert.equal(user.loginDelayedUntil.getTime(), delayBefore);

  // Once the progressive delay passes, valid login succeeds and clears the failure counter.
  user.loginDelayedUntil = new Date(Date.now() - 10);
  const recovered = await postLogin(user.email, 'CorrectHorse1!');
  assert.equal(recovered.status, 200);
  assert.equal(recovered.body.data.user.email, user.email);
  assert.equal(user.failedLoginAttempts, 0);
  assert.equal(user.lastFailedLoginAt, null);
  assert.equal(user.loginDelayedUntil, null);
});

test('parallel login requests serialize via atomic reservation before bcrypt.compare and lost CAS fails closed', async () => {
  usersById.clear();
  usersByEmail.clear();

  const passwordHash = await bcrypt.hash('CorrectHorse1!', 4);
  const user = seedVerifiedUser({ id: 'u-race', email: 'race-login@example.com', passwordHash });

  let realPasswordCompares = 0;
  let dummyPasswordCompares = 0;
  const origCompare = bcrypt.compare;
  bcrypt.compare = async (candidate, hash) => {
    if (hash === user.password) realPasswordCompares += 1;
    else dummyPasswordCompares += 1;
    return origCompare(candidate, hash);
  };

  try {
    // Send 12 parallel login attempts simultaneously from attempt 0.
    // Only 4 guesses (3 free + 1 triggering 2s delay) may reach user.password comparison;
    // the remaining 8 must see DELAYED (after CAS retries) and never check user.password.
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, idx) => authService
        .login({ email: user.email, password: `WrongGuess${idx}!` })
        .catch((err) => err)),
    );

    assert.equal(results.every((err) => err.statusCode === 401 && err.code === 'INVALID_CREDENTIALS'), true);
    assert.equal(user.failedLoginAttempts, 4);
    assert.ok(user.loginDelayedUntil instanceof Date);
    assert.equal(realPasswordCompares, 4);
    assert.equal(dummyPasswordCompares, 8);

    // Next: simulate delay just expired at failedLoginAttempts=4 and send 6 parallel requests.
    // Strictly ONE may win reservation (4 -> 5, setting 4s delay) and check user.password.
    user.loginDelayedUntil = new Date(Date.now() - 10);
    realPasswordCompares = 0;
    dummyPasswordCompares = 0;

    const afterDelayResults = await Promise.all(
      Array.from({ length: 6 }, (_, idx) => authService
        .login({ email: user.email, password: `BurstGuess${idx}!` })
        .catch((err) => err)),
    );

    assert.equal(afterDelayResults.every((err) => err.statusCode === 401 && err.code === 'INVALID_CREDENTIALS'), true);
    assert.equal(user.failedLoginAttempts, 5);
    assert.equal(realPasswordCompares, 1);
    assert.equal(dummyPasswordCompares, 5);

    // Finally: force ALL CAS updates to lose (> MAX_LOGIN_RESERVATION_ATTEMPTS=8).
    // Verify reserveLoginAttempt fails closed as DELAYED with ZERO real password checks.
    user.loginDelayedUntil = null;
    forceCasLostRemaining = 10;
    realPasswordCompares = 0;
    dummyPasswordCompares = 0;

    await assert.rejects(
      () => authService.login({ email: user.email, password: 'CorrectHorse1!' }),
      (err) => err.statusCode === 401 && err.code === 'INVALID_CREDENTIALS',
    );
    assert.equal(realPasswordCompares, 0);
    assert.equal(dummyPasswordCompares, 1);
    forceCasLostRemaining = 0;
  } finally {
    bcrypt.compare = origCompare;
  }
});
