const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');

const REQUEST_CONTEXT_SYMBOL = Symbol.for('@vercel/request-context');

test('backend/index.js exports the Express app without calling listen() or prisma.$connect()', async (t) => {
  const prevVercel = process.env.VERCEL;
  process.env.VERCEL = '1';

  const prismaPath = require.resolve('../src/database/prisma');
  const prevPrismaCache = require.cache[prismaPath];
  let connectCalled = false;
  require.cache[prismaPath] = {
    id: prismaPath,
    filename: prismaPath,
    loaded: true,
    exports: {
      $connect: async () => { connectCalled = true; },
      $disconnect: async () => {},
    },
  };

  const indexPath = require.resolve('../index');
  const serverPath = require.resolve('../src/server');
  delete require.cache[indexPath];
  delete require.cache[serverPath];

  t.after(() => {
    delete require.cache[indexPath];
    delete require.cache[serverPath];
    if (prevPrismaCache) require.cache[prismaPath] = prevPrismaCache;
    else delete require.cache[prismaPath];
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
  });

  const exportedApp = require('../index');
  assert.equal(typeof exportedApp, 'function');
  assert.equal(typeof exportedApp.listen, 'function');
  assert.equal(connectCalled, false);

  const server = exportedApp.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const res = await fetch(`http://127.0.0.1:${server.address().port}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('src/server.js startServer connects Prisma, binds port locally, and shuts down cleanly', async (t) => {
  const prevVercel = process.env.VERCEL;
  delete process.env.VERCEL;

  const prismaPath = require.resolve('../src/database/prisma');
  const prevPrismaCache = require.cache[prismaPath];
  let connectCount = 0;
  let disconnectCount = 0;
  require.cache[prismaPath] = {
    id: prismaPath,
    filename: prismaPath,
    loaded: true,
    exports: {
      $connect: async () => { connectCount += 1; },
      $disconnect: async () => { disconnectCount += 1; },
    },
  };

  const envPath = require.resolve('../src/config/env');
  const prevEnvCache = require.cache[envPath];
  require.cache[envPath] = {
    id: envPath,
    filename: envPath,
    loaded: true,
    exports: { port: 0 },
  };

  const serverPath = require.resolve('../src/server');
  delete require.cache[serverPath];

  const { startServer, shutdown } = require('../src/server');
  assert.equal(connectCount, 0);

  const server = await startServer();
  t.after(async () => {
    await shutdown('SIGTERM');
    delete require.cache[serverPath];
    if (prevEnvCache) require.cache[envPath] = prevEnvCache;
    else delete require.cache[envPath];
    if (prevPrismaCache) require.cache[prismaPath] = prevPrismaCache;
    else delete require.cache[prismaPath];
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
  });

  assert.equal(connectCount, 1);
  assert.ok(server.listening);
  const res = await fetch(`http://127.0.0.1:${server.address().port}/health`);
  assert.equal(res.status, 200);

  await shutdown('SIGTERM');
  assert.equal(disconnectCount, 1);
  assert.equal(server.listening, false);
});

test('prisma.getDatabaseUrl configures pgbouncer=true on port 6543 and connection_limit=1 on serverless', () => {
  const prisma = require('../src/database/prisma');

  assert.equal(
    prisma.getDatabaseUrl('postgresql://postgres:pw@host.pooler.supabase.com:6543/postgres', { isServerless: true }),
    'postgresql://postgres:pw@host.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1',
  );

  assert.equal(
    prisma.getDatabaseUrl('postgresql://postgres:pw@host.pooler.supabase.com:6543/postgres?pgbouncer=true', { isServerless: true }),
    'postgresql://postgres:pw@host.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1',
  );

  assert.equal(
    prisma.getDatabaseUrl('postgresql://postgres:pw@host.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=3', { isServerless: true }),
    'postgresql://postgres:pw@host.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=3',
  );

  assert.equal(
    prisma.getDatabaseUrl('postgresql://postgres:pw@host.pooler.supabase.com:6543/postgres?pgbouncer=true', { isServerless: false }),
    'postgresql://postgres:pw@host.pooler.supabase.com:6543/postgres?pgbouncer=true',
  );

  assert.equal(prisma.getDatabaseUrl(undefined, { isServerless: true }), undefined);
  assert.equal(prisma.getDatabaseUrl('', { isServerless: true }), undefined);
});

test('forgotPassword and resendResetOtp wrap background email delivery in Vercel waitUntil and handle failures', async (t) => {
  const authServicePath = require.resolve('../src/modules/auth/auth.service');
  const authRepoPath = require.resolve('../src/modules/auth/auth.repository');
  const emailServicePath = require.resolve('../src/services/email.service');

  const prevAuthService = require.cache[authServicePath];
  const prevAuthRepo = require.cache[authRepoPath];
  const prevEmailService = require.cache[emailServicePath];
  const prevContext = globalThis[REQUEST_CONTEXT_SYMBOL];

  let sessionRecord = null;
  let shouldRejectMail = false;
  let resolveSlowSend;
  const userRecord = {
    id: 'user-waituntil-1',
    name: 'Aspirant',
    email: 'aspirant@example.test',
  };

  require.cache[authRepoPath] = {
    id: authRepoPath,
    filename: authRepoPath,
    loaded: true,
    exports: {
      async findUserByEmail(email) {
        return email === userRecord.email ? userRecord : null;
      },
      async findPasswordResetSessionByUserId(userId) {
        return sessionRecord && sessionRecord.userId === userId ? { ...sessionRecord } : null;
      },
      async createPasswordResetSession(data) {
        sessionRecord = { id: 'reset-session-1', ...data };
        return { ...sessionRecord };
      },
      async updatePasswordResetSessionIfUnchanged(expected, data) {
        if (!sessionRecord || sessionRecord.id !== expected.id) return false;
        Object.assign(sessionRecord, data);
        return true;
      },
    },
  };

  require.cache[emailServicePath] = {
    id: emailServicePath,
    filename: emailServicePath,
    loaded: true,
    exports: {
      async sendVerificationEmail() {},
      sendPasswordResetOtp() {
        if (shouldRejectMail) {
          const err = new Error('Simulated Zoho SMTP error');
          err.code = 'ECONNREFUSED';
          return Promise.reject(err);
        }
        return new Promise((resolve) => {
          resolveSlowSend = resolve;
        });
      },
    },
  };

  delete require.cache[authServicePath];

  const trackedPromises = [];
  globalThis[REQUEST_CONTEXT_SYMBOL] = {
    get() {
      return {
        waitUntil(promise) {
          trackedPromises.push(promise);
        },
      };
    },
  };

  t.after(() => {
    if (prevContext === undefined) delete globalThis[REQUEST_CONTEXT_SYMBOL];
    else globalThis[REQUEST_CONTEXT_SYMBOL] = prevContext;

    if (prevAuthService) require.cache[authServicePath] = prevAuthService;
    else delete require.cache[authServicePath];

    if (prevAuthRepo) require.cache[authRepoPath] = prevAuthRepo;
    else delete require.cache[authRepoPath];

    if (prevEmailService) require.cache[emailServicePath] = prevEmailService;
    else delete require.cache[emailServicePath];
  });

  const authService = require('../src/modules/auth/auth.service');

  const forgotRes = await authService.forgotPassword({ email: userRecord.email });
  assert.match(forgotRes.message, /If an account exists/);
  assert.equal(trackedPromises.length, 1);

  let settled = false;
  trackedPromises[0].then(() => { settled = true; });
  await Promise.resolve();
  assert.equal(settled, false);

  resolveSlowSend();
  await trackedPromises[0];
  assert.equal(settled, true);

  sessionRecord.lastSentAt = new Date(Date.now() - 61_000);
  shouldRejectMail = true;
  const resendRes = await authService.resendResetOtp({ email: userRecord.email });
  assert.match(resendRes.message, /If an account exists/);
  assert.equal(trackedPromises.length, 2);
  await assert.doesNotReject(() => trackedPromises[1]);
});
