const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');

// Ensure Prisma cannot be called by /health even if accidentally referenced.
let prismaQueryCount = 0;
const prismaPath = require.resolve('../src/database/prisma');
require.cache[prismaPath] = {
  id: prismaPath,
  filename: prismaPath,
  loaded: true,
  exports: {
    $queryRaw() {
      prismaQueryCount += 1;
      throw new Error('Prisma must not be queried by /health');
    },
  },
};

process.env.NODE_ENV = 'development';
const app = require('../src/app');
const rateLimit = require('../src/middleware/rate-limit');
const errorHandler = require('../src/middleware/error-handler');

const { createApp, parseTrustProxy } = app;

async function getCsrfHeaders(baseUrl) {
  const response = await fetch(`${baseUrl}/api/auth/csrf-token`);
  let csrfToken = '';
  for (const raw of response.headers.getSetCookie()) {
    const [pair] = raw.split(';');
    const [name, value] = pair.split('=');
    if (name?.trim() === 'gq_csrf') {
      csrfToken = decodeURIComponent(value.trim());
    }
  }
  return {
    'content-type': 'application/json',
    'x-csrf-token': csrfToken,
    cookie: `gq_csrf=${encodeURIComponent(csrfToken)}`,
  };
}

test('parseTrustProxy parses valid hop counts as numbers, disables on empty/false/0, and rejects true or invalid values', () => {
  assert.equal(parseTrustProxy(undefined), false);
  assert.equal(parseTrustProxy(null), false);
  assert.equal(parseTrustProxy(''), false);
  assert.equal(parseTrustProxy('   '), false);
  assert.equal(parseTrustProxy('false'), false);
  assert.equal(parseTrustProxy('FALSE'), false);
  assert.equal(parseTrustProxy(false), false);
  assert.equal(parseTrustProxy('0'), false);
  assert.equal(parseTrustProxy(0), false);

  assert.equal(parseTrustProxy('1'), 1);
  assert.equal(typeof parseTrustProxy('1'), 'number');
  assert.equal(parseTrustProxy(' 2 '), 2);
  assert.equal(typeof parseTrustProxy(' 2 '), 'number');
  assert.equal(parseTrustProxy(2), 2);

  for (const invalid of ['true', 'TRUE', true, '-1', -1, '1.5', 1.5, 'abc', 'loopback', '21', 21]) {
    assert.throws(() => parseTrustProxy(invalid), /Invalid TRUST_PROXY/);
  }
});

test('GET /api/test-db returns 404 and GET /health returns 200 without querying the database', async (t) => {
  const testApp = createApp({ trustProxy: undefined });
  assert.equal(testApp.get('trust proxy'), false);

  const server = testApp.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const testDbResponse = await fetch(`${baseUrl}/api/test-db`);
  assert.equal(testDbResponse.status, 404);
  const testDbBody = await testDbResponse.json();
  assert.equal(testDbBody.error.code, 'NOT_FOUND');

  for (let i = 0; i < 20; i += 1) {
    const healthResponse = await fetch(`${baseUrl}/health`);
    assert.equal(healthResponse.status, 200);
    assert.deepEqual(await healthResponse.json(), { status: 'ok' });
  }
  assert.equal(prismaQueryCount, 0);
});

test('one-hop TRUST_PROXY=1 isolates clients and prevents leftmost X-Forwarded-For spoofing on app routes', async (t) => {
  const proxyApp = createApp({ trustProxy: '1' });
  assert.equal(proxyApp.get('trust proxy'), 1);
  assert.equal(typeof proxyApp.get('trust proxy'), 'number');

  const server = proxyApp.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const csrfHeaders = await getCsrfHeaders(baseUrl);

  // /api/contact has max: 5 per IP; validation fails with 400 after rateLimit checks pass.
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { ...csrfHeaders, 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
  }

  // Forging different leftmost X-Forwarded-For entries must still hit 203.0.113.10's exhausted counter.
  for (const spoofedLeft of ['198.51.100.77, 203.0.113.10', '192.0.2.99, 203.0.113.10']) {
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { ...csrfHeaders, 'x-forwarded-for': spoofedLeft },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 429);
    assert.equal((await res.json()).error.code, 'CONTACT_RATE_LIMITED');
  }

  // A different client IP gets its own independent counter.
  const clientB = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { ...csrfHeaders, 'x-forwarded-for': '203.0.113.11' },
    body: JSON.stringify({}),
  });
  assert.equal(clientB.status, 400);
  assert.equal((await clientB.json()).error.code, 'VALIDATION_ERROR');
});

test('multi-hop TRUST_PROXY=2 resolves client IP across two proxies while ignoring leftmost spoofing', async (t) => {
  const twoHopApp = express();
  twoHopApp.set('trust proxy', parseTrustProxy('2'));
  assert.equal(twoHopApp.get('trust proxy'), 2);
  assert.equal(typeof twoHopApp.get('trust proxy'), 'number');

  const limiter = rateLimit({
    windowMs: 60_000,
    max: 1,
    code: 'TEST_RATE_LIMITED',
    message: 'Too many test requests.',
  });
  twoHopApp.get('/__test-two-hop', limiter, (req, res) => {
    res.status(200).json({ ip: req.ip });
  });
  twoHopApp.use(errorHandler);

  const server = twoHopApp.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const first = await fetch(`${baseUrl}/__test-two-hop`, {
    headers: { 'x-forwarded-for': '198.51.100.1, 203.0.113.20, 10.0.0.2' },
  });
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { ip: '203.0.113.20' });

  const spoofedLeft = await fetch(`${baseUrl}/__test-two-hop`, {
    headers: { 'x-forwarded-for': '192.0.2.50, 203.0.113.20, 10.0.0.3' },
  });
  assert.equal(spoofedLeft.status, 429);
  assert.equal((await spoofedLeft.json()).error.code, 'TEST_RATE_LIMITED');

  const otherClient = await fetch(`${baseUrl}/__test-two-hop`, {
    headers: { 'x-forwarded-for': '192.0.2.50, 203.0.113.21, 10.0.0.3' },
  });
  assert.equal(otherClient.status, 200);
  assert.deepEqual(await otherClient.json(), { ip: '203.0.113.21' });
});

test('rateLimit cleans up expired entries automatically so the Map cannot grow indefinitely', async () => {
  const limiter = rateLimit({
    windowMs: 50,
    max: 5,
    cleanupIntervalMs: 30,
    code: 'TEST_RATE_LIMITED',
    message: 'Rate limited.',
  });

  for (let i = 1; i <= 25; i += 1) {
    let nextError = null;
    limiter(
      { ip: `203.0.113.${i}`, socket: {} },
      { set() {} },
      (error) => { nextError = error || null; },
    );
    assert.equal(nextError, null);
  }
  assert.equal(limiter.trackedKeyCount, 25);

  await new Promise((resolve) => setTimeout(resolve, 140));
  assert.equal(limiter.trackedKeyCount, 0);
});
