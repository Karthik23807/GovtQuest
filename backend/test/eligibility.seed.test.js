const assert = require('node:assert/strict');
const { test } = require('node:test');

const { ELIGIBILITY_SEED_EXAMS } = require('../prisma/seed-data');
const { seedEligibilityData } = require('../prisma/seed');
const { DATA_AVAILABILITY, RECORD_STATUSES } = require('../src/modules/eligibility/eligibility.constants');
const { isValidEligibilityRule } = require('../src/modules/eligibility/eligibility.evaluator');

test('seed dataset contains exact 36 DRAFT posts across 4 active boards plus MRB NOT_AVAILABLE with 0 posts', () => {
  const countsByBoard = {};
  let totalPosts = 0;
  let totalRules = 0;

  for (const exam of ELIGIBILITY_SEED_EXAMS) {
    if (!countsByBoard[exam.board]) {
      countsByBoard[exam.board] = { exams: 0, notifications: 0, posts: 0, rules: 0 };
    }
    countsByBoard[exam.board].exams += 1;

    if (exam.board === 'MRB') {
      assert.equal(exam.dataAvailability, DATA_AVAILABILITY.NOT_AVAILABLE);
      assert.equal(exam.status, RECORD_STATUSES.PUBLISHED);
      assert.equal(exam.notifications.length, 0);
      continue;
    }

    assert.equal(exam.dataAvailability, DATA_AVAILABILITY.AVAILABLE);
    assert.equal(exam.status, RECORD_STATUSES.DRAFT);

    for (const notification of exam.notifications) {
      countsByBoard[exam.board].notifications += 1;
      assert.equal(notification.status, RECORD_STATUSES.DRAFT);
      assert.equal(notification.officialSourceUrl, null);
      assert.equal(notification.ageCalculationDate, null);

      for (const post of notification.posts) {
        countsByBoard[exam.board].posts += 1;
        totalPosts += 1;
        assert.equal(post.status, RECORD_STATUSES.DRAFT);
        assert.equal(post.officialPostUrl, null);
        assert.ok(post.rules.length >= 1, `Post ${post.slug} must have at least 1 rule`);

        for (const rule of post.rules) {
          countsByBoard[exam.board].rules += 1;
          totalRules += 1;
          assert.equal(rule.status, RECORD_STATUSES.DRAFT);
          assert.equal(isValidEligibilityRule(rule), true, `Rule for ${post.slug} must be valid`);
        }
      }
    }
  }

  assert.deepEqual(countsByBoard, {
    TNPSC: { exams: 3, notifications: 3, posts: 14, rules: 16 },
    TNUSRB: { exams: 3, notifications: 3, posts: 7, rules: 7 },
    TRB: { exams: 2, notifications: 3, posts: 7, rules: 7 },
    TANGEDCO: { exams: 1, notifications: 1, posts: 8, rules: 8 },
    MRB: { exams: 1, notifications: 0, posts: 0, rules: 0 },
  });
  assert.equal(totalPosts, 36);
  assert.equal(totalRules, 38);
});

test('seedEligibilityData is idempotent and does not duplicate records on re-run', async () => {
  const exams = new Map();
  const notifications = new Map();
  const posts = new Map();
  const rules = new Map();
  let seq = 1;

  const fakePrisma = {
    exam: {
      async findMany() {
        return [...exams.values()];
      },
      async createMany({ data }) {
        for (const item of data) {
          if (!exams.has(item.slug)) {
            exams.set(item.slug, { id: `exam-${seq++}`, ...item });
          }
        }
        return { count: data.length };
      },
      async update({ where, data }) {
        const existing = [...exams.values()].find((r) => r.id === where.id);
        Object.assign(existing, data);
        return existing;
      },
    },
    recruitmentNotification: {
      async findMany() {
        return [...notifications.values()];
      },
      async createMany({ data }) {
        for (const item of data) {
          if (!notifications.has(item.slug)) {
            notifications.set(item.slug, { id: `notif-${seq++}`, ...item });
          }
        }
        return { count: data.length };
      },
      async update({ where, data }) {
        const existing = [...notifications.values()].find((r) => r.id === where.id);
        Object.assign(existing, data);
        return existing;
      },
    },
    examPost: {
      async findMany() {
        return [...posts.values()];
      },
      async createMany({ data }) {
        for (const item of data) {
          if (!posts.has(item.slug)) {
            posts.set(item.slug, { id: `post-${seq++}`, ...item });
          }
        }
        return { count: data.length };
      },
      async update({ where, data }) {
        const existing = [...posts.values()].find((r) => r.id === where.id);
        Object.assign(existing, data);
        return existing;
      },
    },
    eligibilityRule: {
      async findMany() {
        return [...rules.values()];
      },
      async createMany({ data }) {
        for (const item of data) {
          const record = { id: `rule-${seq++}`, ...item };
          rules.set(record.id, record);
        }
        return { count: data.length };
      },
      async update({ where, data }) {
        const existing = rules.get(where.id);
        Object.assign(existing, data);
        return existing;
      },
    },
  };

  const first = await seedEligibilityData(fakePrisma);
  const second = await seedEligibilityData(fakePrisma);

  assert.equal(first.posts, 36);
  assert.equal(second.posts, 36);
  assert.equal(exams.size, 10);
  assert.equal(notifications.size, 10);
  assert.equal(posts.size, 36);
  assert.equal(rules.size, 38);
});
