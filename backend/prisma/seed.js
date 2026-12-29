const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { PrismaClient } = require('@prisma/client');
const { ELIGIBILITY_SEED_EXAMS } = require('./seed-data');
const { DATA_AVAILABILITY, RECORD_STATUSES } = require('../src/modules/eligibility/eligibility.constants');

function createSeedPrismaClient() {
  const rawUrl = process.env.DATABASE_URL || process.env.DIRECT_URL;
  if (!rawUrl) {
    return new PrismaClient();
  }

  const parsed = new URL(rawUrl);
  if (parsed.port === '6543' && !parsed.searchParams.has('pgbouncer')) {
    parsed.searchParams.set('pgbouncer', 'true');
  }
  if (!parsed.searchParams.has('connection_limit')) {
    parsed.searchParams.set('connection_limit', '4');
  }
  if (!parsed.searchParams.has('connect_timeout')) {
    parsed.searchParams.set('connect_timeout', '15');
  }
  if (!parsed.searchParams.has('pool_timeout')) {
    parsed.searchParams.set('pool_timeout', '30');
  }

  return new PrismaClient({
    datasources: { db: { url: parsed.toString() } },
  });
}

async function runWithConcurrency(items, worker, concurrency = 4) {
  let index = 0;
  async function next() {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      await worker(current);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => next());
  await Promise.all(workers);
}

async function seedEligibilityData(prisma) {
  const summary = {
    exams: 0,
    notifications: 0,
    posts: 0,
    rules: 0,
    byBoard: {},
  };

  for (const examInput of ELIGIBILITY_SEED_EXAMS) {
    if (!summary.byBoard[examInput.board]) {
      summary.byBoard[examInput.board] = {
        exams: 0,
        notifications: 0,
        posts: 0,
        rules: 0,
        dataAvailability: examInput.dataAvailability,
      };
    }
    summary.exams += 1;
    summary.byBoard[examInput.board].exams += 1;
    for (const notificationInput of examInput.notifications || []) {
      summary.notifications += 1;
      summary.byBoard[examInput.board].notifications += 1;
      for (const postInput of notificationInput.posts || []) {
        summary.posts += 1;
        summary.byBoard[examInput.board].posts += 1;
        const ruleCount = (postInput.rules || []).length;
        summary.rules += ruleCount;
        summary.byBoard[examInput.board].rules += ruleCount;
      }
    }
  }

  // 1. Exams
  const existingExams = await prisma.exam.findMany({
    select: { id: true, slug: true, status: true },
  });
  const examBySlug = new Map(existingExams.map((row) => [row.slug, row]));

  const examsToCreate = [];
  const examsToUpdate = [];
  for (const examInput of ELIGIBILITY_SEED_EXAMS) {
    const { notifications: _ignored, ...examFields } = examInput;
    const existing = examBySlug.get(examFields.slug);
    if (!existing) {
      examsToCreate.push({
        ...examFields,
        publishedAt: examFields.status === RECORD_STATUSES.PUBLISHED
          ? (examFields.publishedAt || new Date())
          : null,
      });
    } else {
      examsToUpdate.push({
        id: existing.id,
        data: {
          board: examFields.board,
          boardNameEn: examFields.boardNameEn,
          boardNameTa: examFields.boardNameTa,
          nameEn: examFields.nameEn,
          nameTa: examFields.nameTa,
          descriptionEn: examFields.descriptionEn,
          descriptionTa: examFields.descriptionTa,
          dataAvailability: examFields.dataAvailability,
          sortOrder: examFields.sortOrder,
          ...(examFields.dataAvailability === DATA_AVAILABILITY.NOT_AVAILABLE
            ? {
                status: RECORD_STATUSES.PUBLISHED,
                publishedAt: examFields.publishedAt || new Date(),
                archivedAt: null,
              }
            : {}),
        },
      });
    }
  }

  if (examsToCreate.length > 0) {
    await prisma.exam.createMany({ data: examsToCreate, skipDuplicates: true });
  }
  await runWithConcurrency(examsToUpdate, ({ id, data }) =>
    prisma.exam.update({ where: { id }, data }),
  );

  const syncedExams = await prisma.exam.findMany({ select: { id: true, slug: true } });
  const examIdBySlug = new Map(syncedExams.map((row) => [row.slug, row.id]));

  // 2. Recruitment Notifications
  const existingNotifications = await prisma.recruitmentNotification.findMany({
    select: { id: true, slug: true },
  });
  const notificationBySlug = new Map(existingNotifications.map((row) => [row.slug, row]));

  const notificationsToCreate = [];
  const notificationsToUpdate = [];
  for (const examInput of ELIGIBILITY_SEED_EXAMS) {
    const examId = examIdBySlug.get(examInput.slug);
    for (const notificationInput of examInput.notifications || []) {
      const { posts: _ignoredPosts, ...notificationFields } = notificationInput;
      const existing = notificationBySlug.get(notificationFields.slug);
      if (!existing) {
        notificationsToCreate.push({ ...notificationFields, examId });
      } else {
        notificationsToUpdate.push({
          id: existing.id,
          data: {
            examId,
            titleEn: notificationFields.titleEn,
            titleTa: notificationFields.titleTa,
            notificationNumber: notificationFields.notificationNumber,
            notificationDate: notificationFields.notificationDate,
            notificationDateLabel: notificationFields.notificationDateLabel,
            ageCalculationDate: notificationFields.ageCalculationDate,
            officialSourceUrl: notificationFields.officialSourceUrl,
            officialSourceLabel: notificationFields.officialSourceLabel,
            sortOrder: notificationFields.sortOrder,
          },
        });
      }
    }
  }

  if (notificationsToCreate.length > 0) {
    await prisma.recruitmentNotification.createMany({ data: notificationsToCreate, skipDuplicates: true });
  }
  await runWithConcurrency(notificationsToUpdate, ({ id, data }) =>
    prisma.recruitmentNotification.update({ where: { id }, data }),
  );

  const syncedNotifications = await prisma.recruitmentNotification.findMany({
    select: { id: true, slug: true },
  });
  const notificationIdBySlug = new Map(syncedNotifications.map((row) => [row.slug, row.id]));

  // 3. Exam Posts
  const existingPosts = await prisma.examPost.findMany({
    select: { id: true, slug: true },
  });
  const postBySlug = new Map(existingPosts.map((row) => [row.slug, row]));

  const postsToCreate = [];
  const postsToUpdate = [];
  for (const examInput of ELIGIBILITY_SEED_EXAMS) {
    for (const notificationInput of examInput.notifications || []) {
      const notificationId = notificationIdBySlug.get(notificationInput.slug);
      for (const postInput of notificationInput.posts || []) {
        const { rules: _ignoredRules, ...postFields } = postInput;
        const existing = postBySlug.get(postFields.slug);
        if (!existing) {
          postsToCreate.push({ ...postFields, notificationId });
        } else {
          postsToUpdate.push({
            id: existing.id,
            data: {
              notificationId,
              titleEn: postFields.titleEn,
              titleTa: postFields.titleTa,
              educationalQualEn: postFields.educationalQualEn,
              educationalQualTa: postFields.educationalQualTa,
              minQualificationEn: postFields.minQualificationEn,
              minQualificationTa: postFields.minQualificationTa,
              eligibleCandidatesEn: postFields.eligibleCandidatesEn,
              eligibleCandidatesTa: postFields.eligibleCandidatesTa,
              physicalStandardsEn: postFields.physicalStandardsEn,
              physicalStandardsTa: postFields.physicalStandardsTa,
              otherConditionsEn: postFields.otherConditionsEn,
              otherConditionsTa: postFields.otherConditionsTa,
              officialPostUrl: postFields.officialPostUrl,
              sortOrder: postFields.sortOrder,
            },
          });
        }
      }
    }
  }

  if (postsToCreate.length > 0) {
    await prisma.examPost.createMany({ data: postsToCreate, skipDuplicates: true });
  }
  await runWithConcurrency(postsToUpdate, ({ id, data }) =>
    prisma.examPost.update({ where: { id }, data }),
  );

  const syncedPosts = await prisma.examPost.findMany({
    select: { id: true, slug: true },
  });
  const postIdBySlug = new Map(syncedPosts.map((row) => [row.slug, row.id]));

  // 4. Eligibility Rules
  const existingRules = await prisma.eligibilityRule.findMany({
    select: { id: true, postId: true, sortOrder: true, status: true },
  });
  const ruleByKey = new Map(
    existingRules.map((row) => [`${row.postId}:${row.sortOrder}`, row]),
  );

  const rulesToCreate = [];
  const rulesToUpdate = [];
  for (const examInput of ELIGIBILITY_SEED_EXAMS) {
    for (const notificationInput of examInput.notifications || []) {
      for (const postInput of notificationInput.posts || []) {
        const postId = postIdBySlug.get(postInput.slug);
        for (const ruleFields of postInput.rules || []) {
          const key = `${postId}:${ruleFields.sortOrder}`;
          const existing = ruleByKey.get(key);
          if (!existing) {
            rulesToCreate.push({ ...ruleFields, postId });
          } else {
            rulesToUpdate.push({
              id: existing.id,
              data: {
                ...ruleFields,
                status: existing.status,
              },
            });
          }
        }
      }
    }
  }

  if (rulesToCreate.length > 0) {
    await prisma.eligibilityRule.createMany({ data: rulesToCreate });
  }
  await runWithConcurrency(rulesToUpdate, ({ id, data }) =>
    prisma.eligibilityRule.update({ where: { id }, data }),
  );

  return summary;
}

if (require.main === module) {
  const prisma = createSeedPrismaClient();
  seedEligibilityData(prisma)
    .then((summary) => {
      console.log('Eligibility seed completed (all active posts seeded as DRAFT; MRB as NOT_AVAILABLE):');
      console.log(JSON.stringify(summary, null, 2));
    })
    .catch((error) => {
      console.error('Seed failed:', error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = { seedEligibilityData };
