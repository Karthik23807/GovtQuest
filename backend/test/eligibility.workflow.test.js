const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const bcrypt = require('bcrypt');

const { DATA_AVAILABILITY, RECORD_STATUSES } = require('../src/modules/eligibility/eligibility.constants');

const users = new Map();
const exams = new Map();
const notifications = new Map();
const posts = new Map();
const rules = new Map();
let idCounter = 1;

function nextUuid(prefixNum = idCounter++) {
  return `00000000-0000-4000-8000-${String(prefixNum).padStart(12, '0')}`;
}

function hydrateCatalog() {
  return [...exams.values()].map((exam) => ({
    ...exam,
    notifications: [...notifications.values()]
      .filter((n) => n.examId === exam.id)
      .map((n) => ({
        ...n,
        posts: [...posts.values()]
          .filter((p) => p.notificationId === n.id)
          .map((p) => ({
            ...p,
            eligibilityRules: [...rules.values()].filter((r) => r.postId === p.id),
          })),
      })),
  }));
}

function hydratePost(post) {
  if (!post) return null;
  const notif = notifications.get(post.notificationId);
  const exam = notif ? exams.get(notif.examId) : null;
  return {
    ...post,
    notification: notif ? { ...notif, exam } : null,
    eligibilityRules: [...rules.values()].filter((r) => r.postId === post.id),
  };
}

const authRepoPath = require.resolve('../src/modules/auth/auth.repository');
require.cache[authRepoPath] = {
  id: authRepoPath,
  filename: authRepoPath,
  loaded: true,
  exports: {
    async findUserByEmail(email) {
      return users.get(email) || null;
    },
    async findUserById(id) {
      return [...users.values()].find((u) => u.id === id) || null;
    },
    async findUserAuthById(id) {
      const user = [...users.values()].find((u) => u.id === id);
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
        reservedFailedLoginAttempts: 1,
        reservedLastFailedLoginAt: new Date(),
      };
    },
    async resetFailedLoginAttemptsIfCurrent() {
      return true;
    },
  },
};

const eligibilityRepoPath = require.resolve('../src/modules/eligibility/eligibility.repository');
require.cache[eligibilityRepoPath] = {
  id: eligibilityRepoPath,
  filename: eligibilityRepoPath,
  loaded: true,
  exports: {
    async findPublishedCatalog() {
      return hydrateCatalog()
        .filter((e) => e.status === RECORD_STATUSES.PUBLISHED && !e.archivedAt)
        .map((e) => ({
          ...e,
          notifications: e.notifications
            .filter((n) => n.status === RECORD_STATUSES.PUBLISHED && !n.archivedAt)
            .map((n) => ({
              ...n,
              posts: n.posts
                .filter((p) => p.status === RECORD_STATUSES.PUBLISHED && !p.archivedAt)
                .map((p) => ({
                  ...p,
                  eligibilityRules: p.eligibilityRules.filter(
                    (r) => r.status === RECORD_STATUSES.PUBLISHED && !r.archivedAt,
                  ),
                })),
            })),
        }));
    },
    async findPostByIdOrSlug(postIdOrSlug) {
      const found =
        posts.get(postIdOrSlug)
        || [...posts.values()].find((p) => p.slug === postIdOrSlug)
        || null;
      return hydratePost(found);
    },
    async findAdminTree({ includeArchived = false } = {}) {
      const keep = (item) => includeArchived || !item.archivedAt;
      return hydrateCatalog()
        .filter(keep)
        .map((e) => ({
          ...e,
          notifications: e.notifications
            .filter(keep)
            .map((n) => ({
              ...n,
              posts: n.posts
                .filter(keep)
                .map((p) => ({
                  ...p,
                  eligibilityRules: p.eligibilityRules.filter(keep),
                })),
            })),
        }));
    },
    async findExamById(id) {
      return exams.get(id) || null;
    },
    async createExam(data) {
      if ([...exams.values()].some((e) => e.slug === data.slug)) {
        const err = new Error('Duplicate slug');
        err.code = 'P2002';
        throw err;
      }
      const record = { id: nextUuid(), ...data, createdAt: new Date(), updatedAt: new Date() };
      exams.set(record.id, record);
      return record;
    },
    async updateExam(id, data) {
      const record = exams.get(id);
      Object.assign(record, data, { updatedAt: new Date() });
      return record;
    },
    async archiveExam(id, userId) {
      const record = exams.get(id);
      Object.assign(record, { status: RECORD_STATUSES.ARCHIVED, archivedAt: new Date(), updatedById: userId });
      return record;
    },
    async findNotificationById(id) {
      const n = notifications.get(id);
      if (!n) return null;
      return { ...n, exam: exams.get(n.examId) };
    },
    async createNotification(data) {
      const record = { id: nextUuid(), ...data, createdAt: new Date(), updatedAt: new Date() };
      notifications.set(record.id, record);
      return record;
    },
    async updateNotification(id, data) {
      const record = notifications.get(id);
      Object.assign(record, data, { updatedAt: new Date() });
      return record;
    },
    async archiveNotification(id, userId) {
      const record = notifications.get(id);
      Object.assign(record, { status: RECORD_STATUSES.ARCHIVED, archivedAt: new Date(), updatedById: userId });
      return record;
    },
    async findPostById(id) {
      return hydratePost(posts.get(id) || null);
    },
    async createPostWithRules(postData, rulesData) {
      const post = { id: nextUuid(), ...postData, createdAt: new Date(), updatedAt: new Date() };
      posts.set(post.id, post);
      for (const r of rulesData || []) {
        const rule = {
          id: nextUuid(),
          postId: post.id,
          ...r,
          status: RECORD_STATUSES.DRAFT,
          archivedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        rules.set(rule.id, rule);
      }
      return hydratePost(post);
    },
    async updatePostWithOptionalRules(postId, postData, rulesData, userId) {
      const post = posts.get(postId);
      Object.assign(post, postData, { updatedAt: new Date() });
      if (Array.isArray(rulesData)) {
        for (const r of rules.values()) {
          if (r.postId === postId && !r.archivedAt) {
            r.status = RECORD_STATUSES.ARCHIVED;
            r.archivedAt = new Date();
            r.updatedById = userId;
          }
        }
        for (const r of rulesData) {
          const rule = {
            id: nextUuid(),
            postId,
            ...r,
            status: RECORD_STATUSES.DRAFT,
            archivedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          rules.set(rule.id, rule);
        }
      }
      return hydratePost(post);
    },
    async publishPostAndValidRules(postId, validRuleIds, userId) {
      const now = new Date();
      for (const id of validRuleIds) {
        const r = rules.get(id);
        if (r && r.postId === postId) {
          Object.assign(r, { status: RECORD_STATUSES.PUBLISHED, publishedAt: now, updatedById: userId });
        }
      }
      const post = posts.get(postId);
      Object.assign(post, { status: RECORD_STATUSES.PUBLISHED, publishedAt: now, updatedById: userId });
      return hydratePost(post);
    },
    async updatePostStatus(postId, status, userId) {
      const post = posts.get(postId);
      Object.assign(post, {
        status,
        publishedAt: status === RECORD_STATUSES.PUBLISHED ? new Date() : null,
        updatedById: userId,
      });
      return hydratePost(post);
    },
    async archivePost(id, userId) {
      const post = posts.get(id);
      Object.assign(post, { status: RECORD_STATUSES.ARCHIVED, archivedAt: new Date(), updatedById: userId });
      return post;
    },
    async findRuleById(id) {
      const r = rules.get(id);
      if (!r) return null;
      return { ...r, post: posts.get(r.postId) };
    },
    async createRule(data) {
      const r = { id: nextUuid(), ...data, createdAt: new Date(), updatedAt: new Date() };
      rules.set(r.id, r);
      return r;
    },
    async updateRuleAndMaybeRevertPost(ruleId, ruleData, postIdToRevert, userId) {
      const r = rules.get(ruleId);
      Object.assign(r, ruleData, { updatedAt: new Date() });
      if (postIdToRevert && posts.has(postIdToRevert)) {
        const p = posts.get(postIdToRevert);
        p.status = RECORD_STATUSES.DRAFT;
        p.publishedAt = null;
        p.updatedById = userId;
      }
      return r;
    },
    async archiveRule(id, userId) {
      const r = rules.get(id);
      Object.assign(r, { status: RECORD_STATUSES.ARCHIVED, archivedAt: new Date(), updatedById: userId });
      return r;
    },
  },
};

process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';

const app = require('../src/app');

async function createLoggedInClient(baseUrl, email, password) {
  const csrfRes = await fetch(`${baseUrl}/api/auth/csrf-token`);
  const csrfCookie = csrfRes.headers.getSetCookie().find((c) => c.startsWith('gq_csrf='));
  let csrf = decodeURIComponent(csrfCookie.split(';')[0].split('=')[1]);
  let cookieHeader = `gq_csrf=${encodeURIComponent(csrf)}`;

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-csrf-token': csrf,
      cookie: cookieHeader,
    },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(loginRes.status, 200);
  const cookies = loginRes.headers.getSetCookie();
  const sessionPair = cookies.find((c) => c.startsWith('gq_session=')).split(';')[0];
  const rotatedCsrfPair = cookies.find((c) => c.startsWith('gq_csrf='));
  if (rotatedCsrfPair) {
    csrf = decodeURIComponent(rotatedCsrfPair.split(';')[0].split('=')[1]);
  }
  cookieHeader = `${sessionPair}; gq_csrf=${encodeURIComponent(csrf)}`;

  return {
    async request(method, path, body, { useCsrf = true } = {}) {
      const headers = { cookie: cookieHeader };
      if (body !== undefined) headers['content-type'] = 'application/json';
      if (useCsrf && method !== 'GET') headers['x-csrf-token'] = csrf;
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: res.status, body: await res.json() };
    },
  };
}

test('eligibility and admin APIs enforce authorization, hide drafts, require verified official URLs, revert edits to DRAFT, and archive instead of deleting', async (t) => {
  const passwordHash = await bcrypt.hash('CorrectHorse1!', 10);
  users.set('aspirant@example.com', {
    id: nextUuid(),
    name: 'Aspirant',
    email: 'aspirant@example.com',
    password: passwordHash,
    role: 'USER',
    isEmailVerified: true,
    tokenVersion: 0,
  });
  users.set('admin@example.com', {
    id: nextUuid(),
    name: 'Admin',
    email: 'admin@example.com',
    password: passwordHash,
    role: 'ADMIN',
    isEmailVerified: true,
    tokenVersion: 0,
  });

  // Seed MRB NOT_AVAILABLE published exam + 1 DRAFT TNUSRB exam/notif/post/rule
  const mrbExamId = nextUuid();
  exams.set(mrbExamId, {
    id: mrbExamId,
    slug: 'mrb-pending',
    board: 'MRB',
    boardNameEn: 'MRB',
    boardNameTa: 'MRB',
    nameEn: 'MRB Recruitment Examinations',
    nameTa: 'MRB தேர்வுகள்',
    descriptionEn: 'Data not yet available',
    descriptionTa: 'தரவு இன்னும் கிடைக்கவில்லை',
    dataAvailability: DATA_AVAILABILITY.NOT_AVAILABLE,
    status: RECORD_STATUSES.PUBLISHED,
    archivedAt: null,
    sortOrder: 50,
  });

  const draftExamId = nextUuid();
  exams.set(draftExamId, {
    id: draftExamId,
    slug: 'tnusrb-draft-exam',
    board: 'TNUSRB',
    boardNameEn: 'TNUSRB',
    boardNameTa: 'TNUSRB',
    nameEn: 'TNUSRB Common Recruitment',
    nameTa: 'TNUSRB பொது ஆட்சேர்ப்பு',
    dataAvailability: DATA_AVAILABILITY.AVAILABLE,
    status: RECORD_STATUSES.DRAFT,
    archivedAt: null,
    sortOrder: 20,
  });

  const draftNotifId = nextUuid();
  notifications.set(draftNotifId, {
    id: draftNotifId,
    examId: draftExamId,
    slug: 'tnusrb-draft-notif',
    titleEn: 'TNUSRB Common Recruitment 2025',
    titleTa: 'TNUSRB 2025',
    notificationDate: null,
    ageCalculationDate: null,
    officialSourceUrl: null,
    status: RECORD_STATUSES.DRAFT,
    archivedAt: null,
    sortOrder: 1,
  });

  const draftPostId = nextUuid();
  posts.set(draftPostId, {
    id: draftPostId,
    notificationId: draftNotifId,
    slug: 'tnusrb-fireman-draft',
    titleEn: 'Fireman',
    titleTa: 'தீயணைப்பாளர்',
    physicalStandardsEn: 'Physical fitness, endurance and medical fitness',
    physicalStandardsTa: 'உடல் தகுதி மற்றும் மருத்துவத் தகுதி',
    officialPostUrl: null,
    status: RECORD_STATUSES.DRAFT,
    archivedAt: null,
    sortOrder: 1,
  });

  const draftRuleId = nextUuid();
  rules.set(draftRuleId, {
    id: draftRuleId,
    postId: draftPostId,
    ageRuleStatus: 'RANGE',
    ageMin: 18,
    ageMaxGeneral: 26,
    hasNoUpperAgeLimit: false,
    categoryAgeRules: { general: { min: 18, max: 26 }, reserved: { min: 18, max: null } },
    requiredEducationLevels: ['sslc_10th'],
    higherQualificationRestricted: false,
    requiredSubjects: ['any'],
    marksRuleStatus: 'NOT_SPECIFIED',
    requiredCertificates: { allOf: [], anyOfGroups: [] },
    higherQualCannotSubstitute: false,
    requiresPhysicalTest: true,
    physicalRuleStatus: 'TEST_AT_SELECTION',
    otherRuleChecks: {},
    status: RECORD_STATUSES.DRAFT,
    archivedAt: null,
    sortOrder: 1,
  });

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  }));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const userClient = await createLoggedInClient(baseUrl, 'aspirant@example.com', 'CorrectHorse1!');
  const adminClient = await createLoggedInClient(baseUrl, 'admin@example.com', 'CorrectHorse1!');

  // 1. Unauthenticated requests blocked with 401
  const unauthCatalog = await fetch(`${baseUrl}/api/eligibility/catalog`);
  assert.equal(unauthCatalog.status, 401);
  const unauthAdmin = await fetch(`${baseUrl}/api/admin/eligibility/tree`);
  assert.equal(unauthAdmin.status, 401);

  // 2. Normal USER cannot access any admin routes (403 FORBIDDEN)
  assert.equal((await userClient.request('GET', '/api/admin/eligibility/tree')).status, 403);
  assert.equal((await userClient.request('POST', '/api/admin/eligibility/exams', { slug: 'x', board: 'TNPSC', boardNameEn: 'TNPSC', boardNameTa: 'TNPSC', nameEn: 'X', nameTa: 'X' })).status, 403);
  assert.equal((await userClient.request('PATCH', `/api/admin/eligibility/posts/${draftPostId}/status`, { status: 'PUBLISHED' })).status, 403);
  assert.equal((await userClient.request('POST', `/api/admin/eligibility/posts/${draftPostId}/archive`)).status, 403);

  // 3. Normal USER sees 0 published posts while records are DRAFT, sees MRB disabled, and gets 404 for DRAFT post detail/check
  const initialCatalog = await userClient.request('GET', '/api/eligibility/catalog');
  assert.equal(initialCatalog.status, 200);
  assert.equal(initialCatalog.body.data.posts.length, 0);
  const mrbBoard = initialCatalog.body.data.boards.find((b) => b.board === 'MRB');
  assert.equal(mrbBoard.disabled, true);
  assert.equal(mrbBoard.statusMessageEn, 'Data not yet available');

  const draftDetail = await userClient.request('GET', `/api/eligibility/posts/${draftPostId}`);
  assert.equal(draftDetail.status, 404);
  const draftCheck = await userClient.request('POST', '/api/eligibility/check', {
    postId: draftPostId,
    age: 22,
    category: 'general',
    educationLevel: 'sslc_10th',
    subject: 'any',
    marksPercentage: 60,
  });
  assert.equal(draftCheck.status, 404);

  // 4. Admin cannot delete permanently (no DELETE routes exist)
  const deleteAttempt = await adminClient.request('DELETE', `/api/admin/eligibility/posts/${draftPostId}`);
  assert.equal(deleteAttempt.status, 404);

  // 5. Admin publishes exam + notification WITHOUT officialSourceUrl -> publishing post MUST FAIL
  assert.equal((await adminClient.request('PATCH', `/api/admin/eligibility/exams/${draftExamId}/status`, { status: 'PUBLISHED' })).status, 200);
  assert.equal((await adminClient.request('PATCH', `/api/admin/eligibility/notifications/${draftNotifId}/status`, { status: 'PUBLISHED' })).status, 200);
  const publishNoUrl = await adminClient.request('PATCH', `/api/admin/eligibility/posts/${draftPostId}/status`, { status: 'PUBLISHED' });
  assert.equal(publishNoUrl.status, 400);
  assert.equal(publishNoUrl.body.error.code, 'PUBLISH_PRECONDITION_FAILED');

  // 6. Admin sets verified officialSourceUrl + ageCalculationDate (reverts notification to DRAFT), re-publishes notification + post
  const notifEdit = await adminClient.request('PATCH', `/api/admin/eligibility/notifications/${draftNotifId}`, {
    officialSourceUrl: 'https://www.tnusrb.tn.gov.in/pdfs/cr2025.pdf',
    ageCalculationDate: '2025-07-01',
  });
  assert.equal(notifEdit.status, 200);
  assert.equal(notifEdit.body.meta.revertedToDraft, true);
  assert.equal(notifEdit.body.data.status, 'DRAFT');

  assert.equal((await adminClient.request('PATCH', `/api/admin/eligibility/notifications/${draftNotifId}/status`, { status: 'PUBLISHED' })).status, 200);
  const publishWithUrl = await adminClient.request('PATCH', `/api/admin/eligibility/posts/${draftPostId}/status`, { status: 'PUBLISHED' });
  assert.equal(publishWithUrl.status, 200);
  assert.equal(publishWithUrl.body.data.status, 'PUBLISHED');

  // 7. User now sees published post and eligibility check computes DOB on ageCalculationDate + notes physical test required
  const liveCatalog = await userClient.request('GET', '/api/eligibility/catalog');
  assert.equal(liveCatalog.body.data.posts.length, 1);
  assert.equal(liveCatalog.body.data.posts[0].slug, 'tnusrb-fireman-draft');

  const eligibleRes = await userClient.request('POST', '/api/eligibility/check', {
    postId: draftPostId,
    dateOfBirth: '1999-07-01',
    category: 'general',
    educationLevel: 'sslc_10th',
    subject: 'any',
    marksPercentage: 65,
  });
  assert.equal(eligibleRes.status, 200);
  assert.equal(eligibleRes.body.data.status, 'eligible');
  assert.equal(eligibleRes.body.data.resolvedAge, 26);
  assert.match(eligibleRes.body.data.resultSummary.en, /still required/i);

  // 8. Editing a published post or rule automatically moves it back to DRAFT and hides it from users
  const editPublishedPost = await adminClient.request('PATCH', `/api/admin/eligibility/posts/${draftPostId}`, {
    otherConditionsEn: 'Updated official notice condition.',
  });
  assert.equal(editPublishedPost.status, 200);
  assert.equal(editPublishedPost.body.meta.revertedToDraft, true);
  assert.equal(editPublishedPost.body.data.status, 'DRAFT');
  assert.equal((await userClient.request('GET', '/api/eligibility/catalog')).body.data.posts.length, 0);

  // Re-publish, then edit rule -> rule + post both revert to DRAFT
  assert.equal((await adminClient.request('PATCH', `/api/admin/eligibility/posts/${draftPostId}/status`, { status: 'PUBLISHED' })).status, 200);
  const editPublishedRule = await adminClient.request('PATCH', `/api/admin/eligibility/rules/${draftRuleId}`, {
    ageMin: 18,
  });
  assert.equal(editPublishedRule.status, 200);
  assert.equal(editPublishedRule.body.meta.revertedToDraft, true);
  assert.equal(posts.get(draftPostId).status, 'DRAFT');

  // 9. Archive instead of delete -> excluded from default admin tree and locked from further edits/publishes
  const archivePost = await adminClient.request('POST', `/api/admin/eligibility/posts/${draftPostId}/archive`);
  assert.equal(archivePost.status, 200);
  assert.equal(archivePost.body.data.status, 'ARCHIVED');

  const adminTreeDefault = await adminClient.request('GET', '/api/admin/eligibility/tree');
  assert.equal(adminTreeDefault.body.data.exams.find((e) => e.id === draftExamId).notifications[0].posts.length, 0);
  const adminTreeWithArchived = await adminClient.request('GET', '/api/admin/eligibility/tree?includeArchived=true');
  assert.equal(adminTreeWithArchived.body.data.exams.find((e) => e.id === draftExamId).notifications[0].posts.length, 1);

  const editArchived = await adminClient.request('PATCH', `/api/admin/eligibility/posts/${draftPostId}`, { titleEn: 'Should Fail' });
  assert.equal(editArchived.status, 409);
  assert.equal(editArchived.body.error.code, 'ARCHIVED_RECORD');

  // 10. Normal user is blocked across notification & rule admin routes too
  assert.equal((await userClient.request('PATCH', `/api/admin/eligibility/notifications/${draftNotifId}/status`, { status: 'PUBLISHED' })).status, 403);
  assert.equal((await userClient.request('PATCH', `/api/admin/eligibility/rules/${draftRuleId}`, { ageMin: 19 })).status, 403);
  assert.equal((await userClient.request('POST', `/api/admin/eligibility/rules/${draftRuleId}/archive`)).status, 403);

  // 11. Flagged TANGEDCO Computer knowledge rule blocks publishing until confirmed/cleared
  const flaggedPostRes = await adminClient.request('POST', '/api/admin/eligibility/posts', {
    notificationId: draftNotifId,
    slug: 'tangedco-ja-accounts-test',
    titleEn: 'Junior Assistant (Accounts)',
    titleTa: 'இளநிலை உதவியாளர் (கணக்கு)',
    officialPostUrl: 'https://www.tangedco.gov.in/recruitment',
    rules: [
      {
        ageRuleStatus: 'NOTIFICATION_SPECIFIC',
        ageMin: 18,
        requiredEducationLevels: ['bachelors'],
        requiredSubjects: ['commerce'],
        marksRuleStatus: 'NOT_SPECIFIED',
        requiredCertificates: { allOf: ['computer_knowledge'], anyOfGroups: [] },
        otherRuleChecks: {
          needsOfficialVerification: true,
          verificationNoteEn: 'Verify Computer knowledge requirement against official TANGEDCO notification.',
        },
      },
    ],
  });
  assert.equal(flaggedPostRes.status, 201);
  const flaggedPostId = flaggedPostRes.body.data.id;
  const flaggedRuleId = flaggedPostRes.body.data.eligibilityRules[0].id;

  const publishBlocked = await adminClient.request('PATCH', `/api/admin/eligibility/posts/${flaggedPostId}/status`, { status: 'PUBLISHED' });
  assert.equal(publishBlocked.status, 400);
  assert.equal(publishBlocked.body.error.code, 'OFFICIAL_VERIFICATION_REQUIRED');

  const confirmVerification = await adminClient.request('PATCH', `/api/admin/eligibility/rules/${flaggedRuleId}`, {
    otherRuleChecks: { needsOfficialVerification: false },
  });
  assert.equal(confirmVerification.status, 200);

  const publishAfterConfirm = await adminClient.request('PATCH', `/api/admin/eligibility/posts/${flaggedPostId}/status`, { status: 'PUBLISHED' });
  assert.equal(publishAfterConfirm.status, 200);
  assert.equal(publishAfterConfirm.body.data.status, 'PUBLISHED');
});
