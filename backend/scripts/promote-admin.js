const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { PrismaClient } = require('@prisma/client');
const { isValidLegacyEmail, normalizeEmailInput } = require('../src/utils/validation');

function createDirectPrismaClient() {
  const connectionUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  return new PrismaClient(
    connectionUrl ? { datasources: { db: { url: connectionUrl } } } : undefined,
  );
}

async function promoteAdminByEmail(rawEmail, { prisma = null } = {}) {
  const email = normalizeEmailInput(rawEmail);
  if (!email || !isValidLegacyEmail(email)) {
    throw new Error('Provide a valid email address via --email <verified-user-email>.');
  }

  const client = prisma || createDirectPrismaClient();
  const shouldDisconnect = !prisma;

  try {
    const user = await client.user.findUnique({
      where: { email },
      select: { id: true, email: true, isEmailVerified: true, role: true },
    });

    if (!user) {
      throw new Error(`No user account found for ${email}. Sign up and verify email first.`);
    }

    if (!user.isEmailVerified) {
      throw new Error(`User ${email} has not verified their email yet. Verify OTP before promoting.`);
    }

    if (user.role === 'ADMIN') {
      return { status: 'ALREADY_ADMIN', email: user.email, userId: user.id };
    }

    const result = await client.user.updateMany({
      where: { id: user.id, isEmailVerified: true },
      data: {
        role: 'ADMIN',
        tokenVersion: { increment: 1 },
      },
    });

    if (result.count !== 1) {
      throw new Error(`Failed to promote ${email}; account state changed concurrently.`);
    }

    return { status: 'PROMOTED', email: user.email, userId: user.id };
  } finally {
    if (shouldDisconnect && typeof client.$disconnect === 'function') {
      await client.$disconnect();
    }
  }
}

function parseEmailArg(argv) {
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--email' && argv[index + 1]) {
      return argv[index + 1];
    }
    if (arg.startsWith('--email=')) {
      return arg.slice('--email='.length);
    }
  }
  return '';
}

if (require.main === module) {
  const rawEmail = parseEmailArg(process.argv.slice(2));
  promoteAdminByEmail(rawEmail)
    .then((outcome) => {
      if (outcome.status === 'ALREADY_ADMIN') {
        console.log(`Account ${outcome.email} is already an ADMIN.`);
      } else {
        console.log(`Promoted ${outcome.email} to ADMIN and rotated active sessions (tokenVersion incremented).`);
      }
    })
    .catch((error) => {
      console.error(error.message || 'Unable to promote admin user.');
      process.exitCode = 1;
    });
}

module.exports = {
  promoteAdminByEmail,
  parseEmailArg,
};
