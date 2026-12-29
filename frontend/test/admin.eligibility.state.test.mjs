import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { dashboardNavItems } from "../src/config/dashboardNav.js";
import { createAdminEligibilityApi } from "../src/dashboard/admin eligibility/adminEligibilityApiFactory.js";
import {
  buildConfirmVerificationPayload,
  buildExamPayload,
  buildNotificationPayload,
  buildPostPayload,
  buildPostPublishReview,
  buildRulePayload,
  canAccessAdminRoute,
  doesEditRevertPublished,
  filterAdminExams,
  getVisibleDashboardNavItems,
  summarizeAdminTree,
} from "../src/dashboard/admin eligibility/adminEligibilityState.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const enLocale = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../src/i18n/locales/en.json"), "utf8"),
);
const taLocale = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../src/i18n/locales/ta.json"), "utf8"),
);

function createFixtures() {
  const flaggedRule = {
    id: "rule-tangedco-ja",
    status: "DRAFT",
    archivedAt: null,
    trackNameEn: "Junior Assistant (Accounts)",
    trackNameTa: "இளநிலை உதவியாளர் (கணக்கு)",
    ageRuleStatus: "NOTIFICATION_SPECIFIC",
    ageMin: 18,
    ageMaxGeneral: null,
    hasNoUpperAgeLimit: false,
    marksRuleStatus: "NOT_SPECIFIED",
    physicalRuleStatus: "NONE",
    requiredEducationLevels: ["bachelors"],
    requiredSubjects: ["commerce"],
    requiredCertificates: { allOf: ["computer_knowledge"], anyOfGroups: [] },
    otherRuleChecks: {
      needsOfficialVerification: true,
      verificationNoteEn: "Confirm Computer knowledge prerequisite against official TANGEDCO notification.",
      verificationNoteTa: "அதிகாரப்பூர்வ TANGEDCO அறிவிப்பில் கணினி அறிவு நிபந்தனையை சரிபார்க்கவும்.",
    },
  };

  const tangedcoPost = {
    id: "post-tangedco-ja",
    slug: "tangedco-junior-assistant-accounts",
    status: "DRAFT",
    archivedAt: null,
    titleEn: "Junior Assistant (Accounts)",
    titleTa: "இளநிலை உதவியாளர் (கணக்கு)",
    officialPostUrl: null,
    eligibilityRules: [flaggedRule],
  };

  const tangedcoNotif = {
    id: "notif-tangedco",
    slug: "tangedco-2025",
    status: "PUBLISHED",
    archivedAt: null,
    titleEn: "TANGEDCO Recruitment",
    titleTa: "TANGEDCO ஆட்சேர்ப்பு",
    notificationDate: "2025-07-01T00:00:00.000Z",
    ageCalculationDate: "2025-07-01T00:00:00.000Z",
    officialSourceUrl: "https://www.tangedco.gov.in/recruitment",
    posts: [tangedcoPost],
  };

  const tangedcoExam = {
    id: "exam-tangedco",
    slug: "tangedco-recruitment",
    board: "TANGEDCO",
    status: "PUBLISHED",
    archivedAt: null,
    dataAvailability: "AVAILABLE",
    nameEn: "TANGEDCO Direct Recruitment",
    nameTa: "TANGEDCO நேரடி ஆட்சேர்ப்பு",
    notifications: [tangedcoNotif],
  };

  const mrbExam = {
    id: "exam-mrb",
    slug: "mrb-pending",
    board: "MRB",
    status: "PUBLISHED",
    archivedAt: null,
    dataAvailability: "NOT_AVAILABLE",
    nameEn: "MRB Examinations",
    nameTa: "MRB தேர்வுகள்",
    notifications: [],
  };

  return { flaggedRule, tangedcoPost, tangedcoNotif, tangedcoExam, mrbExam };
}

test("normal users are blocked from AdminRoute and sidebar hides the admin link", () => {
  assert.equal(canAccessAdminRoute(null), false);
  assert.equal(canAccessAdminRoute({ id: "u1", role: "USER" }), false);
  assert.equal(canAccessAdminRoute({ id: "a1", role: "ADMIN" }), true);

  const userNav = getVisibleDashboardNavItems(dashboardNavItems, { role: "USER" });
  assert.equal(userNav.some((item) => item.to === "/dashboard/admin/eligibility"), false);
  assert.equal(userNav.some((item) => item.to === "/dashboard/eligibility"), true);

  const adminNav = getVisibleDashboardNavItems(dashboardNavItems, { role: "ADMIN" });
  assert.equal(adminNav.some((item) => item.to === "/dashboard/admin/eligibility"), true);

  assert.ok(enLocale.common.adminRequiredTitle);
  assert.ok(taLocale.common.adminRequiredTitle);
  assert.ok(enLocale.dashboard.nav.adminEligibility);
  assert.ok(taLocale.dashboard.nav.adminEligibility);
});

test("summarizeAdminTree and filterAdminExams track counts and TANGEDCO verification flag", () => {
  const { tangedcoExam, mrbExam } = createFixtures();
  const summary = summarizeAdminTree([tangedcoExam, mrbExam]);

  assert.equal(summary.examCount, 2);
  assert.equal(summary.notificationCount, 1);
  assert.equal(summary.postCount, 1);
  assert.equal(summary.ruleCount, 1);
  assert.equal(summary.draftPostCount, 1);
  assert.equal(summary.flaggedCount, 1);

  const flaggedOnly = filterAdminExams([tangedcoExam, mrbExam], { onlyFlagged: true });
  assert.equal(flaggedOnly.length, 1);
  assert.equal(flaggedOnly[0].board, "TANGEDCO");

  const searchMrb = filterAdminExams([tangedcoExam, mrbExam], { query: "mrb" });
  assert.equal(searchMrb.length, 1);
  assert.equal(searchMrb[0].board, "MRB");
});

test("buildPostPublishReview blocks missing parents, missing URL, and unverified TANGEDCO Computer knowledge flag", () => {
  const { flaggedRule, tangedcoPost, tangedcoNotif, tangedcoExam } = createFixtures();

  const blockedByFlag = buildPostPublishReview(tangedcoExam, tangedcoNotif, tangedcoPost);
  assert.equal(blockedByFlag.canPublish, false);
  assert.equal(blockedByFlag.checks.examPublished, true);
  assert.equal(blockedByFlag.checks.notificationPublished, true);
  assert.equal(blockedByFlag.checks.hasValidRule, true);
  assert.equal(blockedByFlag.checks.hasValidOfficialUrl, true);
  assert.equal(blockedByFlag.checks.noFlaggedVerification, false);
  assert.equal(blockedByFlag.flaggedRules.length, 1);

  const confirmPayload = buildConfirmVerificationPayload(flaggedRule);
  const confirmedPost = {
    ...tangedcoPost,
    eligibilityRules: [{ ...flaggedRule, ...confirmPayload }],
  };
  const readyAfterConfirm = buildPostPublishReview(tangedcoExam, tangedcoNotif, confirmedPost);
  assert.equal(readyAfterConfirm.canPublish, true);
  assert.equal(readyAfterConfirm.flaggedRules.length, 0);

  const blockedNoUrl = buildPostPublishReview(
    tangedcoExam,
    { ...tangedcoNotif, officialSourceUrl: null },
    confirmedPost,
  );
  assert.equal(blockedNoUrl.canPublish, false);
  assert.equal(blockedNoUrl.checks.hasValidOfficialUrl, false);

  const blockedDraftNotif = buildPostPublishReview(
    tangedcoExam,
    { ...tangedcoNotif, status: "DRAFT" },
    confirmedPost,
  );
  assert.equal(blockedDraftNotif.canPublish, false);
  assert.equal(blockedDraftNotif.checks.notificationPublished, false);
});

test("doesEditRevertPublished and payload builders handle warnings and null coercion", () => {
  assert.equal(doesEditRevertPublished({ recordStatus: "DRAFT" }), false);
  assert.equal(doesEditRevertPublished({ recordStatus: "PUBLISHED" }), true);
  assert.equal(
    doesEditRevertPublished({ recordStatus: "DRAFT", parentPostStatus: "PUBLISHED" }),
    true,
  );

  assert.deepEqual(
    buildExamPayload({
      slug: " tnpsc-demo ",
      board: "TNPSC",
      boardNameEn: "TNPSC",
      boardNameTa: "TNPSC",
      nameEn: "Demo",
      nameTa: "மாதிரி",
      descriptionEn: "  ",
      descriptionTa: "",
      sortOrder: "5",
    }),
    {
      slug: "tnpsc-demo",
      board: "TNPSC",
      boardNameEn: "TNPSC",
      boardNameTa: "TNPSC",
      nameEn: "Demo",
      nameTa: "மாதிரி",
      descriptionEn: null,
      descriptionTa: null,
      dataAvailability: "AVAILABLE",
      sortOrder: 5,
    },
  );

  const notifPayload = buildNotificationPayload({
    examId: "11111111-1111-4111-8111-111111111111",
    slug: "demo-2025",
    titleEn: "Demo 2025",
    titleTa: "மாதிரி 2025",
    notificationDate: "",
    ageCalculationDate: "2025-07-01",
    officialSourceUrl: "",
  });
  assert.equal(notifPayload.notificationDate, null);
  assert.equal(notifPayload.ageCalculationDate, "2025-07-01");
  assert.equal(notifPayload.officialSourceUrl, null);

  const postPayload = buildPostPayload({
    notificationId: "22222222-2222-4222-8222-222222222222",
    slug: "demo-post",
    titleEn: "Demo Post",
    titleTa: "மாதிரி பதவி",
    physicalStandardsEn: "",
  });
  assert.equal(postPayload.physicalStandardsEn, null);

  const rulePayload = buildRulePayload({
    ageRuleStatus: "RANGE",
    ageMin: "18",
    ageMaxGeneral: "30",
    requiredEducationLevels: ["bachelors"],
    requiredSubjects: ["commerce"],
    requiredCertificatesAllOf: ["computer_knowledge"],
    needsOfficialVerification: true,
    verificationNoteEn: "Verify note",
  });
  assert.equal(rulePayload.ageMin, 18);
  assert.equal(rulePayload.ageMaxGeneral, 30);
  assert.deepEqual(rulePayload.requiredCertificates.allOf, ["computer_knowledge"]);
  assert.equal(rulePayload.otherRuleChecks.needsOfficialVerification, true);
});

test("adminEligibilityApi sends expected routes, archive POST, and revertedToDraft metadata", async () => {
  const calls = [];
  const fakeClient = {
    async get(url, config) {
      calls.push({ method: "GET", url, config });
      return { data: { data: { exams: [] } } };
    },
    async post(url, body) {
      calls.push({ method: "POST", url, body });
      return { data: { data: { id: "rec-1" } } };
    },
    async patch(url, body) {
      calls.push({ method: "PATCH", url, body });
      return { data: { data: { id: "rec-1", status: "DRAFT" }, meta: { revertedToDraft: true } } };
    },
  };

  const apiClient = createAdminEligibilityApi(fakeClient);
  await apiClient.fetchAdminEligibilityTree({ includeArchived: true });
  await apiClient.createAdminExam({ slug: "x" });
  const notifUpdate = await apiClient.updateAdminNotification("n1", { titleEn: "Y" });
  await apiClient.setAdminPostStatus("p1", "PUBLISHED");
  await apiClient.updateAdminRule("r1", { ageMin: 18 });
  await apiClient.archiveAdminPost("p1");

  assert.equal(notifUpdate.revertedToDraft, true);
  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url}`),
    [
      "GET /admin/eligibility/tree",
      "POST /admin/eligibility/exams",
      "PATCH /admin/eligibility/notifications/n1",
      "PATCH /admin/eligibility/posts/p1/status",
      "PATCH /admin/eligibility/rules/r1",
      "POST /admin/eligibility/posts/p1/archive",
    ],
  );
  assert.deepEqual(calls[0].config, { params: { includeArchived: "true" } });
});
