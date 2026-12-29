const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  parsePublishCliArgs,
  publishConfirmedPosts,
} = require('../scripts/publish-eligibility');
const { DATA_AVAILABILITY, RECORD_STATUSES } = require('../src/modules/eligibility/eligibility.constants');

function createFakePublishPrisma(initialPosts) {
  const exams = new Map();
  const notifications = new Map();
  const posts = new Map();
  const rules = new Map();

  for (const item of initialPosts) {
    exams.set(item.notification.exam.id, { ...item.notification.exam });
    notifications.set(item.notification.id, { ...item.notification });
    posts.set(item.id, { ...item });
    for (const r of item.eligibilityRules) {
      rules.set(r.id, { ...r });
    }
  }

  const tx = {
    exam: {
      async update({ where, data }) {
        const current = exams.get(where.id);
        Object.assign(current, data);
        return current;
      },
    },
    recruitmentNotification: {
      async update({ where, data }) {
        const current = notifications.get(where.id);
        Object.assign(current, data);
        return current;
      },
    },
    examPost: {
      async update({ where, data }) {
        const current = posts.get(where.id);
        Object.assign(current, data);
        return current;
      },
    },
    eligibilityRule: {
      async updateMany({ where, data }) {
        const idSet = new Set(where.id.in);
        for (const rule of rules.values()) {
          if (idSet.has(rule.id)) Object.assign(rule, data);
        }
        return { count: idSet.size };
      },
    },
  };

  return {
    exams,
    notifications,
    posts,
    rules,
    examPost: {
      async findMany({ where }) {
        const slugs = new Set(where.slug.in);
        return [...posts.values()]
          .filter((p) => slugs.has(p.slug))
          .map((p) => ({
            ...p,
            notification: {
              ...notifications.get(p.notification.id),
              exam: exams.get(p.notification.exam.id),
            },
            eligibilityRules: [...rules.values()].filter((r) => r.postId === p.id),
          }));
      },
    },
    async $transaction(fn) {
      return fn(tx);
    },
  };
}

function makeDraftPostFixture({
  slug = 'tnusrb-fireman',
  board = 'TNUSRB',
  dataAvailability = DATA_AVAILABILITY.AVAILABLE,
  officialSourceUrl = null,
  officialPostUrl = null,
  archived = false,
  hasValidRule = true,
} = {}) {
  const examId = `exam-${board}`;
  const notifId = `notif-${slug}`;
  const postId = `post-${slug}`;
  return {
    id: postId,
    slug,
    status: archived ? RECORD_STATUSES.ARCHIVED : RECORD_STATUSES.DRAFT,
    archivedAt: archived ? new Date() : null,
    officialPostUrl,
    notification: {
      id: notifId,
      status: RECORD_STATUSES.DRAFT,
      archivedAt: null,
      officialSourceUrl,
      notificationDate: null,
      ageCalculationDate: null,
      exam: {
        id: examId,
        board,
        dataAvailability,
        status: RECORD_STATUSES.DRAFT,
        archivedAt: null,
      },
    },
    eligibilityRules: hasValidRule
      ? [
          {
            id: `rule-${slug}`,
            postId,
            ageRuleStatus: 'RANGE',
            ageMin: 18,
            ageMaxGeneral: 26,
            hasNoUpperAgeLimit: false,
            categoryAgeRules: { general: { min: 18, max: 26 } },
            requiredEducationLevels: ['sslc_10th'],
            requiredSubjects: ['any'],
            marksRuleStatus: 'NOT_SPECIFIED',
            requiredCertificates: { allOf: [], anyOfGroups: [] },
            physicalRuleStatus: 'TEST_AT_SELECTION',
            otherRuleChecks: {},
            status: RECORD_STATUSES.DRAFT,
            archivedAt: null,
          },
        ]
      : [],
  };
}

test('publish CLI parser and publishConfirmedPosts refuse posts without verified official URLs and never guess dates', async () => {
  const parsedArgs = parsePublishCliArgs([
    '--posts=trb-tntet-paper-1, tnusrb-fireman',
    '--source-url',
    'https://www.tnusrb.tn.gov.in/',
    '--notification-date',
    '2025-08-21',
    '--age-calc-date=2025-07-01',
  ]);
  assert.deepEqual(parsedArgs, {
    slugs: ['trb-tntet-paper-1', 'tnusrb-fireman'],
    officialSourceUrl: 'https://www.tnusrb.tn.gov.in/',
    notificationDate: '2025-08-21',
    ageCalculationDate: '2025-07-01',
  });

  const prismaNoUrl = createFakePublishPrisma([
    makeDraftPostFixture({ slug: 'tnusrb-fireman', officialSourceUrl: null }),
    makeDraftPostFixture({ slug: 'trb-tntet-paper-1', board: 'TRB', officialSourceUrl: null }),
  ]);

  // Refuses empty slugs
  await assert.rejects(
    () => publishConfirmedPosts({ slugs: [], prisma: prismaNoUrl }),
    /Specify explicit confirmed post slugs/,
  );

  // Refuses missing official source URL
  await assert.rejects(
    () => publishConfirmedPosts({ slugs: ['tnusrb-fireman'], prisma: prismaNoUrl }),
    /no verified official source URL/,
  );
  assert.equal(prismaNoUrl.posts.get('post-tnusrb-fireman').status, RECORD_STATUSES.DRAFT);

  // Refuses invalid source URL
  await assert.rejects(
    () => publishConfirmedPosts({
      slugs: ['tnusrb-fireman'],
      officialSourceUrl: 'ftp://invalid.tn.gov.in',
      prisma: prismaNoUrl,
    }),
    /valid http:\/\/ or https:\/\//,
  );

  // Refuses archived, MRB NOT_AVAILABLE, ruleless, or flagged-verification posts
  const flaggedTangedco = makeDraftPostFixture({
    slug: 'tangedco-junior-assistant-accounts',
    board: 'TANGEDCO',
    officialSourceUrl: 'https://www.tangedco.gov.in',
  });
  flaggedTangedco.eligibilityRules[0].otherRuleChecks = {
    needsOfficialVerification: true,
    verificationNoteEn: 'Confirm Computer knowledge prerequisite against official TANGEDCO notification.',
  };
  const prismaEdge = createFakePublishPrisma([
    makeDraftPostFixture({ slug: 'mrb-sample', board: 'MRB', dataAvailability: DATA_AVAILABILITY.NOT_AVAILABLE, officialSourceUrl: 'https://mrb.tn.gov.in' }),
    makeDraftPostFixture({ slug: 'archived-post', archived: true, officialSourceUrl: 'https://tnpsc.gov.in' }),
    makeDraftPostFixture({ slug: 'ruleless-post', hasValidRule: false, officialSourceUrl: 'https://tnpsc.gov.in' }),
    flaggedTangedco,
  ]);
  await assert.rejects(
    () => publishConfirmedPosts({ slugs: ['mrb-sample'], prisma: prismaEdge }),
    /NOT_AVAILABLE/,
  );
  await assert.rejects(
    () => publishConfirmedPosts({ slugs: ['archived-post'], prisma: prismaEdge }),
    /archived/i,
  );
  await assert.rejects(
    () => publishConfirmedPosts({ slugs: ['ruleless-post'], prisma: prismaEdge }),
    /no valid non-archived eligibility rule/,
  );
  await assert.rejects(
    () => publishConfirmedPosts({ slugs: ['tangedco-junior-assistant-accounts'], prisma: prismaEdge }),
    /unverified flagged item/i,
  );

  // Publishes ONLY confirmed slug with valid URL, leaving unconfirmed sibling in DRAFT and null dates untouched
  const result = await publishConfirmedPosts({
    slugs: ['tnusrb-fireman'],
    officialSourceUrl: 'https://www.tnusrb.tn.gov.in/pdfs/cr2025.pdf',
    prisma: prismaNoUrl,
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].slug, 'tnusrb-fireman');
  assert.equal(prismaNoUrl.posts.get('post-tnusrb-fireman').status, RECORD_STATUSES.PUBLISHED);
  assert.equal(prismaNoUrl.posts.get('post-trb-tntet-paper-1').status, RECORD_STATUSES.DRAFT);
  assert.equal(prismaNoUrl.notifications.get('notif-tnusrb-fireman').notificationDate, null);
  assert.equal(prismaNoUrl.notifications.get('notif-tnusrb-fireman').ageCalculationDate, null);
});
