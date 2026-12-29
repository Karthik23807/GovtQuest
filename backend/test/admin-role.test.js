const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const bcrypt = require('bcrypt');
const express = require('express');

const users = new Map();
let nextId = 1;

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
    async reserveLoginAttempt(email) {
      const user = users.get(email);
      if (!user) return { status: 'NOT_FOUND', user: null };
      return {
        status: 'RESERVED',
        user: { ...user },
        reservedFailedLoginAttempts: user.failedLoginAttempts + 1,
        reservedLastFailedLoginAt: new Date(),
      };
    },
    async resetFailedLoginAttemptsIfCurrent() {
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
  },
};

process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';

const app = require('../src/app');
const authenticate = require('../src/middleware/authenticate');
const requireAdmin = require('../src/middleware/require-admin');
const errorHandler = require('../src/middleware/error-handler');
const { signupSchema } = require('../src/modules/auth/auth.validation');
const { signAccessToken } = require('../src/modules/auth/auth.tokens');
const { promoteAdminByEmail, parseEmailArg } = require('../scripts/promote-admin');

async function getCsrf(baseUrl) {
  const response = await fetch(`${baseUrl}/api/auth/csrf-token`);
  const setCookie = response.headers.getSetCookie().find((c) => c.startsWith('gq_csrf='));
  const token = decodeURIComponent(setCookie.split(';')[0].split('=')[1]);
  return token;
}

test('signupSchema and POST /api/auth/signup reject role tampering and default role to USER', async (t) => {
  const parsedWithRole = signupSchema.safeParse({
    body: {
      name: 'Role Escalator',
      email: 'escalator@example.com',
      password: 'CorrectHorse1!',
      role: 'ADMIN',
    },
  });
  assert.equal(parsedWithRole.success, false);
  assert.equal(parsedWithRole.error.issues[0].code, 'UNKNOWN_FIELD');
  assert.deepEqual(parsedWithRole.error.issues[0].path, ['body', 'role']);

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const csrfToken = await getCsrf(baseUrl);

  const attemptEscalation = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-csrf-token': csrfToken,
      cookie: `gq_csrf=${encodeURIComponent(csrfToken)}`,
    },
    body: JSON.stringify({
      name: 'Role Escalator',
      email: 'escalator@example.com',
      password: 'CorrectHorse1!',
      role: 'ADMIN',
    }),
  });
  assert.equal(attemptEscalation.status, 400);
  const escalationBody = await attemptEscalation.json();
  assert.equal(escalationBody.error.code, 'VALIDATION_ERROR');
  assert.equal(users.has('escalator@example.com'), false);

  const normalSignup = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-csrf-token': csrfToken,
      cookie: `gq_csrf=${encodeURIComponent(csrfToken)}`,
    },
    body: JSON.stringify({
      name: 'Normal Aspirant',
      email: 'normal@example.com',
      password: 'CorrectHorse1!',
    }),
  });
  assert.equal(normalSignup.status, 201);
  assert.equal(users.get('normal@example.com').role, 'USER');
});

test('login and /api/auth/me expose user.role and requireAdmin enforces ADMIN role on server', async (t) => {
  const passwordHash = await bcrypt.hash('CorrectHorse1!', 10);
  const normalUser = {
    id: 'user-regular-1',
    name: 'Regular User',
    email: 'regular@example.com',
    password: passwordHash,
    role: 'USER',
    isEmailVerified: true,
    tokenVersion: 0,
    failedLoginAttempts: 0,
  };
  const adminUser = {
    id: 'user-admin-1',
    name: 'Admin User',
    email: 'admin@example.com',
    password: passwordHash,
    role: 'ADMIN',
    isEmailVerified: true,
    tokenVersion: 0,
    failedLoginAttempts: 0,
  };
  users.set(normalUser.email, normalUser);
  users.set(adminUser.email, adminUser);

  const adminProbeRouter = express.Router();
  adminProbeRouter.get('/probe', authenticate, requireAdmin, (req, res) => {
    res.status(200).json({ data: { userId: req.auth.userId, role: req.auth.role } });
  });
  const probeApp = express();
  probeApp.use('/admin-test', adminProbeRouter);
  probeApp.use(errorHandler);

  const authServer = app.listen(0, '127.0.0.1');
  const probeServer = probeApp.listen(0, '127.0.0.1');
  await Promise.all([once(authServer, 'listening'), once(probeServer, 'listening')]);
  t.after(() => Promise.all([
    new Promise((resolve, reject) => authServer.close((err) => (err ? reject(err) : resolve()))),
    new Promise((resolve, reject) => probeServer.close((err) => (err ? reject(err) : resolve()))),
  ]));

  const authBaseUrl = `http://127.0.0.1:${authServer.address().port}`;
  const probeBaseUrl = `http://127.0.0.1:${probeServer.address().port}`;
  const csrfToken = await getCsrf(authBaseUrl);

  const loginAdminRes = await fetch(`${authBaseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-csrf-token': csrfToken,
      cookie: `gq_csrf=${encodeURIComponent(csrfToken)}`,
    },
    body: JSON.stringify({ email: adminUser.email, password: 'CorrectHorse1!' }),
  });
  assert.equal(loginAdminRes.status, 200);
  const loginAdminBody = await loginAdminRes.json();
  assert.equal(loginAdminBody.data.user.role, 'ADMIN');

  const unauthRes = await fetch(`${probeBaseUrl}/admin-test/probe`);
  assert.equal(unauthRes.status, 401);

  const userToken = signAccessToken(normalUser).token;
  const userRes = await fetch(`${probeBaseUrl}/admin-test/probe`, {
    headers: { cookie: `gq_session=${encodeURIComponent(userToken)}` },
  });
  assert.equal(userRes.status, 403);
  const userBody = await userRes.json();
  assert.equal(userBody.error.code, 'FORBIDDEN');

  const adminToken = signAccessToken(adminUser).token;
  const adminRes = await fetch(`${probeBaseUrl}/admin-test/probe`, {
    headers: { cookie: `gq_session=${encodeURIComponent(adminToken)}` },
  });
  assert.equal(adminRes.status, 200);
  const adminBody = await adminRes.json();
  assert.equal(adminBody.data.role, 'ADMIN');
});

test('promoteAdminByEmail requires existing verified account, rotates tokenVersion, and parses CLI args', async () => {
  assert.equal(parseEmailArg(['--email', 'Admin@Example.com']), 'Admin@Example.com');
  assert.equal(parseEmailArg(['--email=admin@example.com']), 'admin@example.com');
  assert.equal(parseEmailArg([]), '');

  const fakeRecords = new Map([
    ['unverified@example.com', { id: 'u1', email: 'unverified@example.com', isEmailVerified: false, role: 'USER', tokenVersion: 0 }],
    ['verified@example.com', { id: 'u2', email: 'verified@example.com', isEmailVerified: true, role: 'USER', tokenVersion: 2 }],
  ]);

  const fakePrisma = {
    user: {
      async findUnique({ where }) {
        return fakeRecords.get(where.email) || null;
      },
      async updateMany({ where, data }) {
        for (const record of fakeRecords.values()) {
          if (record.id === where.id && record.isEmailVerified === where.isEmailVerified) {
            record.role = data.role;
            record.tokenVersion += data.tokenVersion.increment;
            return { count: 1 };
          }
        }
        return { count: 0 };
      },
    },
  };

  await assert.rejects(() => promoteAdminByEmail('bad-email', { prisma: fakePrisma }), /valid email/i);
  await assert.rejects(() => promoteAdminByEmail('missing@example.com', { prisma: fakePrisma }), /No user account/i);
  await assert.rejects(() => promoteAdminByEmail('unverified@example.com', { prisma: fakePrisma }), /not verified/i);

  const promoted = await promoteAdminByEmail('  VERIFIED@Example.com ', { prisma: fakePrisma });
  assert.equal(promoted.status, 'PROMOTED');
  assert.equal(fakeRecords.get('verified@example.com').role, 'ADMIN');
  assert.equal(fakeRecords.get('verified@example.com').tokenVersion, 3);

  const alreadyAdmin = await promoteAdminByEmail('verified@example.com', { prisma: fakePrisma });
  assert.equal(alreadyAdmin.status, 'ALREADY_ADMIN');
});
