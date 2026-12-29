const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { PrismaClient } = require('@prisma/client');

const globalForPrisma = globalThis;

function getDatabaseUrl(
  rawUrl,
  { isServerless = Boolean(process.env.VERCEL) } = {},
) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return undefined;
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return rawUrl;
  }

  if (parsed.port === '6543' && !parsed.searchParams.has('pgbouncer')) {
    parsed.searchParams.set('pgbouncer', 'true');
  }

  if (isServerless && !parsed.searchParams.has('connection_limit')) {
    parsed.searchParams.set('connection_limit', '1');
  }

  return parsed.toString();
}

function createPrismaClient() {
  const url = getDatabaseUrl(process.env.DATABASE_URL);
  return new PrismaClient(
    url ? { datasources: { db: { url } } } : undefined,
  );
}

const prisma = globalForPrisma.__govtQuestPrisma || createPrismaClient();

if (!globalForPrisma.__govtQuestPrisma) {
  globalForPrisma.__govtQuestPrisma = prisma;
}

Object.defineProperty(prisma, 'getDatabaseUrl', {
  value: getDatabaseUrl,
  enumerable: false,
});

module.exports = prisma;
