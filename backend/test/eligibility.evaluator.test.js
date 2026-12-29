const assert = require('node:assert/strict');
const { test } = require('node:test');

const { ELIGIBILITY_SEED_EXAMS } = require('../prisma/seed-data');
const { eligibilityCheckSchema } = require('../src/modules/eligibility/eligibility.validation');
const {
  calculateAgeOnDate,
  canPublishPost,
  evaluatePostEligibility,
  isPostVisibleToUsers,
} = require('../src/modules/eligibility/eligibility.evaluator');
const { RECORD_STATUSES } = require('../src/modules/eligibility/eligibility.constants');

function buildPublishedPostFixture(slug, { notificationOverrides = {}, examOverrides = {}, postOverrides = {} } = {}) {
  for (const exam of ELIGIBILITY_SEED_EXAMS) {
    for (const notification of exam.notifications || []) {
      for (const post of notification.posts || []) {
        if (post.slug === slug) {
          const examRecord = {
            id: `exam-${exam.slug}`,
            ...exam,
            status: RECORD_STATUSES.PUBLISHED,
            archivedAt: null,
            ...examOverrides,
          };
          const notificationRecord = {
            id: `notif-${notification.slug}`,
            ...notification,
            status: RECORD_STATUSES.PUBLISHED,
            archivedAt: null,
            ...notificationOverrides,
            exam: examRecord,
          };
          const rules = post.rules.map((rule, index) => ({
            id: `rule-${post.slug}-${index + 1}`,
            ...rule,
            status: RECORD_STATUSES.PUBLISHED,
            archivedAt: null,
          }));
          return {
            id: `post-${post.slug}`,
            ...post,
            status: RECORD_STATUSES.PUBLISHED,
            archivedAt: null,
            notification: notificationRecord,
            eligibilityRules: rules,
            ...postOverrides,
          };
        }
      }
    }
  }
  throw new Error(`Post fixture not found: ${slug}`);
}

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

test('eligibilityCheckSchema requires postId, validates age/dateOfBirth, and rejects unknown fields', () => {
  assert.equal(
    eligibilityCheckSchema.safeParse({
      body: {
        age: 24,
        category: 'general',
        educationLevel: 'bachelors',
        subject: 'mathematics',
        marksPercentage: 70,
      },
    }).success,
    false,
  );

  assert.equal(
    eligibilityCheckSchema.safeParse({
      body: {
        postId: VALID_UUID,
        category: 'general',
        educationLevel: 'bachelors',
        subject: 'mathematics',
        marksPercentage: 70,
      },
    }).success,
    false,
  );

  assert.equal(
    eligibilityCheckSchema.safeParse({
      body: {
        postId: VALID_UUID,
        dateOfBirth: '2000-02-31',
        category: 'general',
        educationLevel: 'bachelors',
        subject: 'mathematics',
        marksPercentage: 70,
      },
    }).success,
    false,
  );

  assert.equal(
    eligibilityCheckSchema.safeParse({
      body: {
        postId: VALID_UUID,
        age: 24,
        category: 'general',
        educationLevel: 'bachelors',
        subject: 'mathematics',
        marksPercentage: 70,
        unexpectedRoleField: 'ADMIN',
      },
    }).success,
    false,
  );

  assert.equal(
    eligibilityCheckSchema.safeParse({
      body: {
        postId: VALID_UUID,
        dateOfBirth: '2000-05-15',
        category: 'reserved',
        educationLevel: 'bachelors',
        subject: 'mathematics',
        marksPercentage: 65,
        certificates: ['bed'],
        tntetPassed: ['paper2'],
      },
    }).success,
    true,
  );
});

test('visibility and publishing guards require Exam, Notification, Post, and valid Rule to all be PUBLISHED and unarchived', () => {
  const validPublished = buildPublishedPostFixture('trb-tntet-paper-1', {
    notificationOverrides: { officialSourceUrl: 'https://trb.tn.gov.in/tntet-2025' },
  });
  assert.equal(isPostVisibleToUsers(validPublished), true);
  assert.equal(canPublishPost(validPublished, { requireOfficialSourceUrl: true }).ok, true);

  const missingSourcePost = buildPublishedPostFixture('trb-tntet-paper-1');
  assert.equal(canPublishPost(missingSourcePost, { requireOfficialSourceUrl: true }).ok, false);

  const draftExam = buildPublishedPostFixture('trb-tntet-paper-1', {
    examOverrides: { status: RECORD_STATUSES.DRAFT },
  });
  assert.equal(isPostVisibleToUsers(draftExam), false);
  assert.equal(canPublishPost(draftExam).ok, false);

  const archivedNotification = buildPublishedPostFixture('trb-tntet-paper-1', {
    notificationOverrides: { archivedAt: new Date() },
  });
  assert.equal(isPostVisibleToUsers(archivedNotification), false);

  const draftPost = buildPublishedPostFixture('trb-tntet-paper-1', {
    postOverrides: { status: RECORD_STATUSES.DRAFT },
  });
  assert.equal(isPostVisibleToUsers(draftPost), false);

  const noRulesPost = buildPublishedPostFixture('trb-tntet-paper-1', {
    postOverrides: { eligibilityRules: [] },
  });
  assert.equal(isPostVisibleToUsers(noRulesPost), false);
  assert.equal(canPublishPost(noRulesPost).ok, false);

  const draftRulePost = buildPublishedPostFixture('trb-tntet-paper-1');
  draftRulePost.eligibilityRules[0].status = RECORD_STATUSES.DRAFT;
  assert.equal(isPostVisibleToUsers(draftRulePost), false);

  const mrbPost = {
    id: 'mrb-placeholder',
    status: RECORD_STATUSES.PUBLISHED,
    archivedAt: null,
    notification: {
      status: RECORD_STATUSES.PUBLISHED,
      archivedAt: null,
      exam: {
        ...ELIGIBILITY_SEED_EXAMS.find((e) => e.board === 'MRB'),
        status: RECORD_STATUSES.PUBLISHED,
        archivedAt: null,
      },
    },
    eligibilityRules: [],
  };
  assert.equal(isPostVisibleToUsers(mrbPost), false);
  const mrbCheck = evaluatePostEligibility(
    { postId: 'mrb-placeholder', age: 25, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 70, certificates: [], tntetPassed: [] },
    mrbPost,
  );
  assert.equal(mrbCheck.status, 'cannot_determine');
  assert.equal(mrbCheck.reasonCode, 'BOARD_DATA_NOT_AVAILABLE');

  const flaggedTangedco = buildPublishedPostFixture('tangedco-junior-assistant-accounts', {
    notificationOverrides: { officialSourceUrl: 'https://www.tangedco.gov.in/recruitment' },
  });
  const blockedTangedco = canPublishPost(flaggedTangedco, { requireOfficialSourceUrl: true });
  assert.equal(blockedTangedco.ok, false);
  assert.equal(blockedTangedco.code, 'OFFICIAL_VERIFICATION_REQUIRED');

  flaggedTangedco.eligibilityRules[0].otherRuleChecks = { needsOfficialVerification: false };
  assert.equal(canPublishPost(flaggedTangedco, { requireOfficialSourceUrl: true }).ok, true);
});

test('TNPSC rules: not_eligible below min age or missing requirements, boundaries at 18/20/21, cannot_determine when upper age missing', () => {
  const group1 = buildPublishedPostFixture('tnpsc-group-1');
  const group2 = buildPublishedPostFixture('tnpsc-group-2');
  const group4 = buildPublishedPostFixture('tnpsc-group-4');
  const group5a = buildPublishedPostFixture('tnpsc-group-5a');
  const ctse = buildPublishedPostFixture('tnpsc-ctse');

  // Group 1 boundary: 20 -> not_eligible, 21 -> cannot_determine (upper age limit missing)
  assert.equal(
    evaluatePostEligibility(
      { postId: group1.id, age: 20, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 65, certificates: [], tntetPassed: [] },
      group1,
    ).status,
    'not_eligible',
  );
  const group1Boundary21 = evaluatePostEligibility(
    { postId: group1.id, age: 21, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 65, certificates: [], tntetPassed: [] },
    group1,
  );
  assert.equal(group1Boundary21.status, 'cannot_determine');
  assert.ok(group1Boundary21.missingRules.includes('upperAgeLimit'));

  // Group 4 boundary: 17 -> not_eligible, 18 + 10th -> cannot_determine (upper age missing)
  assert.equal(
    evaluatePostEligibility(
      { postId: group4.id, age: 17, category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 60, certificates: [], tntetPassed: [] },
      group4,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: group4.id, age: 18, category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 60, certificates: [], tntetPassed: [] },
      group4,
    ).status,
    'cannot_determine',
  );

  // Group 2 post-dependent min age 18 vs 20
  assert.equal(
    evaluatePostEligibility(
      { postId: group2.id, age: 17, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 60, certificates: [], tntetPassed: [] },
      group2,
    ).status,
    'not_eligible',
  );
  const group2At19 = evaluatePostEligibility(
    { postId: group2.id, age: 19, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 60, certificates: [], tntetPassed: [] },
    group2,
  );
  assert.equal(group2At19.status, 'cannot_determine');
  assert.ok(group2At19.missingRules.includes('postDependentMinAge'));

  // Group 5A without serving_govt_employee -> not_eligible
  assert.equal(
    evaluatePostEligibility(
      { postId: group5a.id, age: 30, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 70, certificates: [], tntetPassed: [] },
      group5a,
    ).status,
    'not_eligible',
  );

  // CTSE: invalid education (10th only) fails all 3 tracks -> not_eligible
  assert.equal(
    evaluatePostEligibility(
      { postId: ctse.id, age: 24, category: 'general', educationLevel: 'sslc_10th', subject: 'eee', marksPercentage: 75, certificates: [], tntetPassed: [] },
      ctse,
    ).status,
    'not_eligible',
  );
  // CTSE: Diploma + EEE hits Track 3 -> cannot_determine (age & vacancies notification-specific)
  const ctseDiploma = evaluatePostEligibility(
    { postId: ctse.id, age: 24, category: 'general', educationLevel: 'diploma', subject: 'eee', marksPercentage: 75, certificates: [], tntetPassed: [] },
    ctse,
  );
  assert.equal(ctseDiploma.status, 'cannot_determine');
  assert.equal(ctseDiploma.selectedTrack.en, 'Diploma / ITI Level');
});

test('TNUSRB rules: eligible General cases, not_eligible bounds, reserved relaxation cannot_determine, and higher-qual warning', () => {
  const constable = buildPublishedPostFixture('tnusrb-pc-grade-2');
  const fireman = buildPublishedPostFixture('tnusrb-fireman');
  const siTaluk = buildPublishedPostFixture('tnusrb-si-taluk');

  // Constable General boundaries: 17 not_eligible, 18 eligible, 26 eligible, 27 not_eligible
  assert.equal(
    evaluatePostEligibility(
      { postId: constable.id, age: 17, category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 55, certificates: [], tntetPassed: [] },
      constable,
    ).status,
    'not_eligible',
  );
  const constableEligible = evaluatePostEligibility(
    { postId: constable.id, age: 18, category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 55, certificates: [], tntetPassed: [] },
    constable,
  );
  assert.equal(constableEligible.status, 'eligible');
  assert.match(constableEligible.resultSummary.en, /still required/i);
  assert.ok(constableEligible.requiredSelectionTests.some((t) => /physical/i.test(t.textEn)));
  assert.equal(
    evaluatePostEligibility(
      { postId: constable.id, age: 26, category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 55, certificates: [], tntetPassed: [] },
      constable,
    ).status,
    'eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: constable.id, age: 27, category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 55, certificates: [], tntetPassed: [] },
      constable,
    ).status,
    'not_eligible',
  );

  // Constable higher-qualification restriction note -> cannot_determine
  const constableGrad = evaluatePostEligibility(
    { postId: constable.id, age: 22, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 70, certificates: [], tntetPassed: [] },
    constable,
  );
  assert.equal(constableGrad.status, 'cannot_determine');
  assert.ok(constableGrad.missingRules.includes('higherQualificationRestriction'));

  // Fireman Reserved age 26 -> eligible (within general limit); age 27 -> cannot_determine (reserved relaxation missing)
  assert.equal(
    evaluatePostEligibility(
      { postId: fireman.id, age: 26, category: 'reserved', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 55, certificates: [], tntetPassed: [] },
      fireman,
    ).status,
    'eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: fireman.id, age: 27, category: 'reserved', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 55, certificates: [], tntetPassed: [] },
      fireman,
    ).status,
    'cannot_determine',
  );

  // SI Taluk boundaries: 19 not_eligible, 20 eligible, 30 eligible, 31 not_eligible, 10th not_eligible
  assert.equal(
    evaluatePostEligibility(
      { postId: siTaluk.id, age: 19, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 65, certificates: [], tntetPassed: [] },
      siTaluk,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: siTaluk.id, age: 20, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 65, certificates: [], tntetPassed: [] },
      siTaluk,
    ).status,
    'eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: siTaluk.id, age: 30, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 65, certificates: [], tntetPassed: [] },
      siTaluk,
    ).status,
    'eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: siTaluk.id, age: 31, category: 'general', educationLevel: 'bachelors', subject: 'any', marksPercentage: 65, certificates: [], tntetPassed: [] },
      siTaluk,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: siTaluk.id, age: 25, category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 65, certificates: [], tntetPassed: [] },
      siTaluk,
    ).status,
    'not_eligible',
  );
});

test('TRB rules: eligible, not_eligible, category age boundaries (18, 53/58, 57), and marks relaxation cannot_determine', () => {
  const tntet1 = buildPublishedPostFixture('trb-tntet-paper-1');
  const asstProf = buildPublishedPostFixture('trb-assistant-professor');
  const pgAsst = buildPublishedPostFixture('trb-pg-assistant');
  const btAsst = buildPublishedPostFixture('trb-graduate-teacher-bt-assistant');

  // TNTET Paper 1: age 17 -> not_eligible, age 18 + 50% + D.El.Ed -> eligible, age 65 -> eligible (no upper age limit)
  assert.equal(
    evaluatePostEligibility(
      { postId: tntet1.id, age: 17, category: 'general', educationLevel: 'hsc_12th', subject: 'any', marksPercentage: 50, certificates: ['deled'], tntetPassed: [] },
      tntet1,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: tntet1.id, age: 18, category: 'general', educationLevel: 'hsc_12th', subject: 'any', marksPercentage: 50, certificates: ['deled'], tntetPassed: [] },
      tntet1,
    ).status,
    'eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: tntet1.id, age: 65, category: 'general', educationLevel: 'hsc_12th', subject: 'any', marksPercentage: 50, certificates: ['deled'], tntetPassed: [] },
      tntet1,
    ).status,
    'eligible',
  );

  // PG Assistant: General 53 eligible / 54 not_eligible; Reserved 58 eligible / 59 not_eligible
  const pgEligible = evaluatePostEligibility(
    { postId: pgAsst.id, age: 53, category: 'general', educationLevel: 'masters', subject: 'mathematics', marksPercentage: 50, certificates: ['bed'], tntetPassed: [] },
    pgAsst,
  );
  assert.equal(pgEligible.status, 'eligible');
  assert.match(pgEligible.resultSummary.en, /still required/i);
  assert.ok(pgEligible.requiredSelectionTests.some((t) => /Tamil Language Eligibility Test/i.test(t.textEn)));
  assert.equal(
    evaluatePostEligibility(
      { postId: pgAsst.id, age: 54, category: 'general', educationLevel: 'masters', subject: 'mathematics', marksPercentage: 50, certificates: ['bed'], tntetPassed: [] },
      pgAsst,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: pgAsst.id, age: 58, category: 'reserved', educationLevel: 'masters', subject: 'mathematics', marksPercentage: 50, certificates: ['bed'], tntetPassed: [] },
      pgAsst,
    ).status,
    'eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: pgAsst.id, age: 59, category: 'reserved', educationLevel: 'masters', subject: 'mathematics', marksPercentage: 50, certificates: ['bed'], tntetPassed: [] },
      pgAsst,
    ).status,
    'not_eligible',
  );

  // Assistant Professor: 57 General eligible, 58 General not_eligible, 58 Reserved cannot_determine, 52% Reserved cannot_determine
  assert.equal(
    evaluatePostEligibility(
      { postId: asstProf.id, age: 57, category: 'general', educationLevel: 'masters', subject: 'physics', marksPercentage: 55, certificates: ['net'], tntetPassed: [] },
      asstProf,
    ).status,
    'eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: asstProf.id, age: 58, category: 'general', educationLevel: 'masters', subject: 'physics', marksPercentage: 55, certificates: ['phd'], tntetPassed: [] },
      asstProf,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: asstProf.id, age: 58, category: 'reserved', educationLevel: 'masters', subject: 'physics', marksPercentage: 55, certificates: ['set_slet'], tntetPassed: [] },
      asstProf,
    ).status,
    'cannot_determine',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: asstProf.id, age: 40, category: 'reserved', educationLevel: 'masters', subject: 'physics', marksPercentage: 52, certificates: ['net'], tntetPassed: [] },
      asstProf,
    ).status,
    'cannot_determine',
  );

  // BT Assistant requires TNTET Paper 2 & listed subject
  assert.equal(
    evaluatePostEligibility(
      { postId: btAsst.id, age: 32, category: 'general', educationLevel: 'bachelors', subject: 'mathematics', marksPercentage: 65, certificates: ['bed'], tntetPassed: ['paper2'] },
      btAsst,
    ).status,
    'eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: btAsst.id, age: 32, category: 'general', educationLevel: 'bachelors', subject: 'mathematics', marksPercentage: 65, certificates: ['bed'], tntetPassed: ['paper1'] },
      btAsst,
    ).status,
    'not_eligible',
  );
});

test('TANGEDCO rules: qualification/certificate checks, non-substitution for Field Assistant, and notification-specific age cannot_determine', () => {
  const aeElectrical = buildPublishedPostFixture('tangedco-ae-electrical');
  const fieldAssistant = buildPublishedPostFixture('tangedco-field-assistant-trainee');
  const aao = buildPublishedPostFixture('tangedco-assistant-accounts-officer');
  const jaAccounts = buildPublishedPostFixture('tangedco-junior-assistant-accounts');

  // AE Electrical: wrong branch -> not_eligible; EEE -> cannot_determine (notification-specific age)
  assert.equal(
    evaluatePostEligibility(
      { postId: aeElectrical.id, age: 25, category: 'general', educationLevel: 'bachelors', subject: 'civil', marksPercentage: 70, certificates: [], tntetPassed: [] },
      aeElectrical,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: aeElectrical.id, age: 25, category: 'general', educationLevel: 'bachelors', subject: 'eee', marksPercentage: 70, certificates: [], tntetPassed: [] },
      aeElectrical,
    ).status,
    'cannot_determine',
  );

  // Field Assistant: B.E. EEE without ITI trade certificate -> not_eligible; ITI Electrician -> cannot_determine (age notification-specific)
  assert.equal(
    evaluatePostEligibility(
      { postId: fieldAssistant.id, age: 23, category: 'general', educationLevel: 'bachelors', subject: 'eee', marksPercentage: 80, certificates: [], tntetPassed: [] },
      fieldAssistant,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: fieldAssistant.id, age: 23, category: 'general', educationLevel: 'iti_ntc_nac', subject: 'any', marksPercentage: 65, certificates: ['iti_electrician'], tntetPassed: [] },
      fieldAssistant,
    ).status,
    'cannot_determine',
  );

  // AAO: missing CA/CMA -> not_eligible; CMA Final -> cannot_determine
  assert.equal(
    evaluatePostEligibility(
      { postId: aao.id, age: 26, category: 'general', educationLevel: 'bachelors', subject: 'commerce', marksPercentage: 65, certificates: [], tntetPassed: [] },
      aao,
    ).status,
    'not_eligible',
  );
  assert.equal(
    evaluatePostEligibility(
      { postId: aao.id, age: 26, category: 'general', educationLevel: 'bachelors', subject: 'commerce', marksPercentage: 65, certificates: ['cma_final'], tntetPassed: [] },
      aao,
    ).status,
    'cannot_determine',
  );

  // Junior Assistant (Accounts): missing computer_knowledge -> not_eligible
  assert.equal(
    evaluatePostEligibility(
      { postId: jaAccounts.id, age: 24, category: 'general', educationLevel: 'bachelors', subject: 'commerce', marksPercentage: 65, certificates: [], tntetPassed: [] },
      jaAccounts,
    ).status,
    'not_eligible',
  );
});

test('dateOfBirth returns cannot_determine when notification ageCalculationDate is missing, and computes exact boundary when present', () => {
  assert.equal(calculateAgeOnDate('1999-07-02', '2025-07-01'), 25);
  assert.equal(calculateAgeOnDate('1999-07-01', '2025-07-01'), 26);
  assert.equal(calculateAgeOnDate('1998-07-01', '2025-07-01'), 27);

  // Missing ageCalculationDate on TNUSRB Fireman -> cannot_determine for DOB check
  const firemanNoCalcDate = buildPublishedPostFixture('tnusrb-fireman');
  const missingCalcResult = evaluatePostEligibility(
    { postId: firemanNoCalcDate.id, dateOfBirth: '2000-01-01', category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 60, certificates: [], tntetPassed: [] },
    firemanNoCalcDate,
  );
  assert.equal(missingCalcResult.status, 'cannot_determine');
  assert.ok(missingCalcResult.missingRules.includes('ageCalculationDate'));

  // With ageCalculationDate = 2025-07-01 on Fireman (18-26 General)
  const firemanWithCalcDate = buildPublishedPostFixture('tnusrb-fireman', {
    notificationOverrides: { ageCalculationDate: new Date('2025-07-01T00:00:00.000Z') },
  });
  const dob26 = evaluatePostEligibility(
    { postId: firemanWithCalcDate.id, dateOfBirth: '1999-07-01', category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 60, certificates: [], tntetPassed: [] },
    firemanWithCalcDate,
  );
  assert.equal(dob26.status, 'eligible');
  assert.equal(dob26.resolvedAge, 26);

  const dob27 = evaluatePostEligibility(
    { postId: firemanWithCalcDate.id, dateOfBirth: '1998-07-01', category: 'general', educationLevel: 'sslc_10th', subject: 'any', marksPercentage: 60, certificates: [], tntetPassed: [] },
    firemanWithCalcDate,
  );
  assert.equal(dob27.status, 'not_eligible');
  assert.equal(dob27.resolvedAge, 27);
});
