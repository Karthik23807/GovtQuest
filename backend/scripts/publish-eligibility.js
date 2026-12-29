const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { PrismaClient } = require('@prisma/client');
const {
  DATA_AVAILABILITY,
  RECORD_STATUSES,
} = require('../src/modules/eligibility/eligibility.constants');
const {
  isValidEligibilityRule,
  isValidOfficialSourceUrl,
} = require('../src/modules/eligibility/eligibility.evaluator');

function createPublishPrismaClient() {
  const rawUrl = process.env.DATABASE_URL || process.env.DIRECT_URL;
  if (!rawUrl) return new PrismaClient();
  const parsed = new URL(rawUrl);
  if (parsed.port === '6543' && !parsed.searchParams.has('pgbouncer')) {
    parsed.searchParams.set('pgbouncer', 'true');
  }
  return new PrismaClient({ datasources: { db: { url: parsed.toString() } } });
}

function parseIsoDateArg(raw, label) {
  if (!raw) return undefined;
  const trimmed = String(raw).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new Error(`${label} must be in YYYY-MM-DD format.`);
  }
  const [year, month, day] = trimmed.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() !== month - 1
    || parsed.getUTCDate() !== day
  ) {
    throw new Error(`${label} is not a valid calendar date.`);
  }
  return parsed;
}

function parsePublishCliArgs(argv) {
  const result = {
    slugs: [],
    officialSourceUrl: undefined,
    notificationDate: undefined,
    ageCalculationDate: undefined,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--posts' && argv[index + 1]) {
      result.slugs = argv[index + 1]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      index += 1;
    } else if (arg.startsWith('--posts=')) {
      result.slugs = arg
        .slice('--posts='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg === '--source-url' && argv[index + 1]) {
      result.officialSourceUrl = argv[index + 1].trim();
      index += 1;
    } else if (arg.startsWith('--source-url=')) {
      result.officialSourceUrl = arg.slice('--source-url='.length).trim();
    } else if (arg === '--notification-date' && argv[index + 1]) {
      result.notificationDate = argv[index + 1].trim();
      index += 1;
    } else if (arg.startsWith('--notification-date=')) {
      result.notificationDate = arg.slice('--notification-date='.length).trim();
    } else if (arg === '--age-calc-date' && argv[index + 1]) {
      result.ageCalculationDate = argv[index + 1].trim();
      index += 1;
    } else if (arg.startsWith('--age-calc-date=')) {
      result.ageCalculationDate = arg.slice('--age-calc-date='.length).trim();
    }
  }

  return result;
}

async function publishConfirmedPosts({
  slugs,
  officialSourceUrl,
  notificationDate,
  ageCalculationDate,
  prisma = null,
} = {}) {
  const uniqueSlugs = [...new Set((Array.isArray(slugs) ? slugs : []).map((s) => String(s).trim()).filter(Boolean))];
  if (uniqueSlugs.length === 0) {
    throw new Error('Specify explicit confirmed post slugs via --posts slug1,slug2.');
  }

  if (officialSourceUrl !== undefined && !isValidOfficialSourceUrl(officialSourceUrl)) {
    throw new Error('Provided --source-url must be a valid http:// or https:// official URL.');
  }

  const parsedNotificationDate = parseIsoDateArg(notificationDate, '--notification-date');
  const parsedAgeCalcDate = parseIsoDateArg(ageCalculationDate, '--age-calc-date');

  const client = prisma || createPublishPrismaClient();
  const shouldDisconnect = !prisma;

  try {
    const foundPosts = await client.examPost.findMany({
      where: { slug: { in: uniqueSlugs } },
      include: {
        notification: { include: { exam: true } },
        eligibilityRules: true,
      },
    });

    const postBySlug = new Map(foundPosts.map((post) => [post.slug, post]));
    const validatedTargets = [];

    for (const slug of uniqueSlugs) {
      const post = postBySlug.get(slug);
      if (!post) {
        throw new Error(`Refusing publish: post "${slug}" was not found.`);
      }
      if (post.archivedAt || post.status === RECORD_STATUSES.ARCHIVED) {
        throw new Error(`Refusing publish: post "${slug}" is archived.`);
      }
      const notification = post.notification;
      const exam = notification?.exam;
      if (!notification || notification.archivedAt || notification.status === RECORD_STATUSES.ARCHIVED) {
        throw new Error(`Refusing publish: parent notification for "${slug}" is missing or archived.`);
      }
      if (!exam || exam.archivedAt || exam.status === RECORD_STATUSES.ARCHIVED) {
        throw new Error(`Refusing publish: parent exam for "${slug}" is missing or archived.`);
      }
      if (exam.dataAvailability !== DATA_AVAILABILITY.AVAILABLE) {
        throw new Error(`Refusing publish: board "${exam.board}" for "${slug}" is marked ${exam.dataAvailability}.`);
      }

      const validRules = (post.eligibilityRules || []).filter(
        (rule) => !rule.archivedAt && rule.status !== RECORD_STATUSES.ARCHIVED && isValidEligibilityRule(rule),
      );
      if (validRules.length === 0) {
        throw new Error(`Refusing publish: post "${slug}" has no valid non-archived eligibility rule.`);
      }

      const effectiveSourceUrl = officialSourceUrl || post.officialPostUrl || notification.officialSourceUrl;
      if (!isValidOfficialSourceUrl(effectiveSourceUrl)) {
        throw new Error(
          `Refusing publish: post "${slug}" has no verified official source URL. Supply --source-url or set officialSourceUrl/officialPostUrl first.`,
        );
      }

      const unverifiedRule = validRules.find(
        (rule) => rule?.otherRuleChecks?.needsOfficialVerification === true,
      );
      if (unverifiedRule) {
        throw new Error(
          `Refusing publish: post "${slug}" has an unverified flagged item (${unverifiedRule.otherRuleChecks.verificationNoteEn || 'needsOfficialVerification'}). Confirm and clear the flag first.`,
        );
      }

      validatedTargets.push({ post, notification, exam, validRules });
    }

    const now = new Date();
    const published = await client.$transaction(async (tx) => {
      const outcomes = [];
      for (const { post, notification, exam, validRules } of validatedTargets) {
        await tx.exam.update({
          where: { id: exam.id },
          data: { status: RECORD_STATUSES.PUBLISHED, publishedAt: now },
        });

        const notifUpdate = {
          status: RECORD_STATUSES.PUBLISHED,
          publishedAt: now,
        };
        if (officialSourceUrl) notifUpdate.officialSourceUrl = officialSourceUrl;
        if (parsedNotificationDate) notifUpdate.notificationDate = parsedNotificationDate;
        if (parsedAgeCalcDate) notifUpdate.ageCalculationDate = parsedAgeCalcDate;

        await tx.recruitmentNotification.update({
          where: { id: notification.id },
          data: notifUpdate,
        });

        await tx.eligibilityRule.updateMany({
          where: { id: { in: validRules.map((r) => r.id) } },
          data: { status: RECORD_STATUSES.PUBLISHED, publishedAt: now },
        });

        await tx.examPost.update({
          where: { id: post.id },
          data: {
            status: RECORD_STATUSES.PUBLISHED,
            publishedAt: now,
            ...(officialSourceUrl ? { officialPostUrl: officialSourceUrl } : {}),
          },
        });

        outcomes.push({
          slug: post.slug,
          board: exam.board,
          officialSourceUrl: officialSourceUrl || post.officialPostUrl || notification.officialSourceUrl,
          publishedRulesCount: validRules.length,
        });
      }
      return outcomes;
    });

    return published;
  } finally {
    if (shouldDisconnect && typeof client.$disconnect === 'function') {
      await client.$disconnect();
    }
  }
}

if (require.main === module) {
  const args = parsePublishCliArgs(process.argv.slice(2));
  publishConfirmedPosts(args)
    .then((published) => {
      console.log('Published confirmed eligibility posts:');
      console.log(JSON.stringify(published, null, 2));
    })
    .catch((error) => {
      console.error(error.message || 'Publish failed.');
      process.exitCode = 1;
    });
}

module.exports = {
  parsePublishCliArgs,
  publishConfirmedPosts,
};
