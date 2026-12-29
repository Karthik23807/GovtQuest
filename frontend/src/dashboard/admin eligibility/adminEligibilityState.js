import { DEFAULT_ELIGIBILITY_OPTIONS } from "../eligibility checker/eligibilityState.js";

export const ADMIN_BOARDS = Object.freeze(["TNPSC", "TNUSRB", "TRB", "MRB", "TANGEDCO"]);

export const DATA_AVAILABILITY_OPTIONS = Object.freeze(["AVAILABLE", "NOT_AVAILABLE"]);

export const AGE_RULE_STATUS_OPTIONS = Object.freeze([
  "RANGE",
  "MIN_ONLY",
  "MAX_ONLY",
  "NOTIFICATION_SPECIFIC",
  "NOT_SPECIFIED",
]);

export const MARKS_RULE_STATUS_OPTIONS = Object.freeze([
  "SPECIFIED",
  "RELAXATION_UNSPECIFIED",
  "NOT_SPECIFIED",
]);

export const PHYSICAL_RULE_STATUS_OPTIONS = Object.freeze([
  "NONE",
  "TEST_AT_SELECTION",
  "MEASUREMENTS_REQUIRED",
]);

export const RULE_SUBJECT_OPTIONS = Object.freeze([
  ...DEFAULT_ELIGIBILITY_OPTIONS.subjects,
  { value: "post_specific", labelEn: "Post-specific discipline", labelTa: "பதவி சார்ந்த பிரிவு" },
]);

export const RULE_CERTIFICATE_OPTIONS = Object.freeze([
  ...DEFAULT_ELIGIBILITY_OPTIONS.certificates,
  { value: "tntet_paper1", labelEn: "TNTET Paper 1", labelTa: "TNTET தாள் 1" },
  { value: "tntet_paper2", labelEn: "TNTET Paper 2", labelTa: "TNTET தாள் 2" },
]);

export function canAccessAdminRoute(user) {
  return Boolean(user && user.role === "ADMIN");
}

export function getVisibleDashboardNavItems(items, user) {
  const list = Array.isArray(items) ? items : [];
  const isAdmin = canAccessAdminRoute(user);
  return list.filter((item) => !item.requiresAdmin || isAdmin);
}

export function toNullableText(value) {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function toNullableInt(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : NaN;
}

export function toNullableNumber(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function formatDateInput(value) {
  if (!value) return "";
  const str = String(value).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : "";
}

export function isValidHttpUrl(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    return Boolean(parsed.hostname && parsed.hostname.includes("."));
  } catch {
    return false;
  }
}

export function isRuleFlaggedForVerification(rule) {
  return Boolean(rule && rule.otherRuleChecks?.needsOfficialVerification === true);
}

export function doesEditRevertPublished({ recordStatus, parentPostStatus = null } = {}) {
  return recordStatus === "PUBLISHED" || parentPostStatus === "PUBLISHED";
}

export function isValidRuleDraftForPublish(rule) {
  if (!rule || rule.archivedAt || rule.status === "ARCHIVED") return false;
  if (!AGE_RULE_STATUS_OPTIONS.includes(rule.ageRuleStatus)) return false;
  if (!MARKS_RULE_STATUS_OPTIONS.includes(rule.marksRuleStatus || "NOT_SPECIFIED")) return false;
  if (!PHYSICAL_RULE_STATUS_OPTIONS.includes(rule.physicalRuleStatus || "NONE")) return false;

  if (
    rule.ageMin !== null
    && rule.ageMin !== undefined
    && (!Number.isInteger(rule.ageMin) || rule.ageMin < 14 || rule.ageMin > 75)
  ) {
    return false;
  }
  if (
    rule.ageMaxGeneral !== null
    && rule.ageMaxGeneral !== undefined
    && (!Number.isInteger(rule.ageMaxGeneral) || rule.ageMaxGeneral < 14 || rule.ageMaxGeneral > 75)
  ) {
    return false;
  }
  if (
    rule.ageMin !== null
    && rule.ageMin !== undefined
    && rule.ageMaxGeneral !== null
    && rule.ageMaxGeneral !== undefined
    && rule.ageMin > rule.ageMaxGeneral
  ) {
    return false;
  }

  return true;
}

export function summarizeAdminTree(exams) {
  const list = Array.isArray(exams) ? exams : [];
  const summary = {
    examCount: list.length,
    notificationCount: 0,
    postCount: 0,
    ruleCount: 0,
    draftPostCount: 0,
    publishedPostCount: 0,
    archivedCount: 0,
    flaggedCount: 0,
  };

  for (const exam of list) {
    if (exam.archivedAt || exam.status === "ARCHIVED") summary.archivedCount += 1;
    const notifications = Array.isArray(exam.notifications) ? exam.notifications : [];
    summary.notificationCount += notifications.length;

    for (const notif of notifications) {
      if (notif.archivedAt || notif.status === "ARCHIVED") summary.archivedCount += 1;
      const posts = Array.isArray(notif.posts) ? notif.posts : [];
      summary.postCount += posts.length;

      for (const post of posts) {
        if (post.archivedAt || post.status === "ARCHIVED") summary.archivedCount += 1;
        else if (post.status === "PUBLISHED") summary.publishedPostCount += 1;
        else summary.draftPostCount += 1;

        const rules = Array.isArray(post.eligibilityRules) ? post.eligibilityRules : [];
        summary.ruleCount += rules.length;
        for (const rule of rules) {
          if (rule.archivedAt || rule.status === "ARCHIVED") summary.archivedCount += 1;
          else if (isRuleFlaggedForVerification(rule)) summary.flaggedCount += 1;
        }
      }
    }
  }

  return summary;
}

function matchesSearchQuery(text, query) {
  if (!query) return true;
  return String(text || "").toLowerCase().includes(query);
}

export function filterAdminExams(
  exams,
  { board = "ALL", status = "ALL", query = "", onlyFlagged = false } = {},
) {
  const list = Array.isArray(exams) ? exams : [];
  const q = String(query || "").trim().toLowerCase();

  return list
    .filter((exam) => board === "ALL" || exam.board === board)
    .map((exam) => {
      const examTextMatches =
        matchesSearchQuery(exam.nameEn, q)
        || matchesSearchQuery(exam.nameTa, q)
        || matchesSearchQuery(exam.slug, q);

      const notifications = (exam.notifications || [])
        .map((notif) => {
          const notifTextMatches =
            examTextMatches
            || matchesSearchQuery(notif.titleEn, q)
            || matchesSearchQuery(notif.titleTa, q)
            || matchesSearchQuery(notif.notificationNumber, q)
            || matchesSearchQuery(notif.slug, q);

          const filteredPosts = (notif.posts || []).filter((post) => {
            const rules = post.eligibilityRules || [];
            const hasFlaggedRule = rules.some(
              (r) => !r.archivedAt && r.status !== "ARCHIVED" && isRuleFlaggedForVerification(r),
            );
            if (onlyFlagged && !hasFlaggedRule) return false;
            if (status !== "ALL" && post.status !== status) return false;
            if (!q) return true;
            return (
              notifTextMatches
              || matchesSearchQuery(post.titleEn, q)
              || matchesSearchQuery(post.titleTa, q)
              || matchesSearchQuery(post.slug, q)
              || rules.some(
                (r) =>
                  matchesSearchQuery(r.trackNameEn, q)
                  || matchesSearchQuery(r.otherRuleChecks?.verificationNoteEn, q),
              )
            );
          });

          const notifMatchesWithoutPosts =
            !onlyFlagged
            && (status === "ALL" || notif.status === status)
            && (notif.posts || []).length === 0
            && notifTextMatches;

          if (filteredPosts.length === 0 && !notifMatchesWithoutPosts) {
            return null;
          }
          return { ...notif, posts: filteredPosts };
        })
        .filter(Boolean);

      const examMatchesWithoutNotifications =
        !onlyFlagged
        && (status === "ALL" || exam.status === status)
        && (exam.notifications || []).length === 0
        && examTextMatches;

      if (notifications.length === 0 && !examMatchesWithoutNotifications) {
        return null;
      }

      return { ...exam, notifications };
    })
    .filter(Boolean);
}

export function buildPostPublishReview(exam, notification, post) {
  const rules = Array.isArray(post?.eligibilityRules) ? post.eligibilityRules : [];
  const activeRules = rules.filter((r) => !r.archivedAt && r.status !== "ARCHIVED");
  const validRules = activeRules.filter(isValidRuleDraftForPublish);
  const flaggedRules = activeRules.filter(isRuleFlaggedForVerification);

  const examPublished = Boolean(
    exam
      && exam.status === "PUBLISHED"
      && !exam.archivedAt
      && exam.dataAvailability === "AVAILABLE",
  );
  const examAvailable = Boolean(exam && exam.dataAvailability === "AVAILABLE");
  const notificationPublished = Boolean(
    notification && notification.status === "PUBLISHED" && !notification.archivedAt,
  );
  const postNotArchived = Boolean(post && !post.archivedAt && post.status !== "ARCHIVED");
  const hasValidRule = validRules.length > 0;

  const effectiveSourceUrl = toNullableText(post?.officialPostUrl)
    || toNullableText(notification?.officialSourceUrl)
    || null;
  const hasValidOfficialUrl = isValidHttpUrl(effectiveSourceUrl);

  const canPublish = Boolean(
    examPublished
      && notificationPublished
      && postNotArchived
      && hasValidRule
      && hasValidOfficialUrl
      && flaggedRules.length === 0,
  );

  const primaryRule = validRules[0] || activeRules[0] || null;
  const effectiveAgeCalcDate = formatDateInput(
    primaryRule?.ageCalculationDateOverride || notification?.ageCalculationDate,
  );
  const notificationDateDisplay = formatDateInput(notification?.notificationDate)
    || notification?.notificationDateLabel
    || "";

  return {
    canPublish,
    checks: {
      examAvailable,
      examPublished,
      notificationPublished,
      postNotArchived,
      hasValidRule,
      hasValidOfficialUrl,
      noFlaggedVerification: flaggedRules.length === 0,
    },
    flaggedRules,
    activeRules,
    validRules,
    effectiveSourceUrl,
    effectiveAgeCalcDate,
    notificationDateDisplay,
  };
}

export function buildConfirmVerificationPayload(rule) {
  const currentChecks = rule?.otherRuleChecks && typeof rule.otherRuleChecks === "object"
    ? rule.otherRuleChecks
    : {};
  return {
    otherRuleChecks: {
      ...currentChecks,
      needsOfficialVerification: false,
      officialVerificationConfirmed: true,
      verificationConfirmedAt: new Date().toISOString(),
    },
  };
}

export function buildExamPayload(values) {
  return {
    slug: String(values.slug || "").trim(),
    board: values.board,
    boardNameEn: String(values.boardNameEn || "").trim(),
    boardNameTa: String(values.boardNameTa || "").trim(),
    nameEn: String(values.nameEn || "").trim(),
    nameTa: String(values.nameTa || "").trim(),
    descriptionEn: toNullableText(values.descriptionEn),
    descriptionTa: toNullableText(values.descriptionTa),
    dataAvailability: values.dataAvailability || "AVAILABLE",
    sortOrder: Number.isInteger(Number(values.sortOrder)) ? Number(values.sortOrder) : 0,
  };
}

export function buildNotificationPayload(values, { isEdit = false } = {}) {
  const payload = {
    slug: String(values.slug || "").trim(),
    titleEn: String(values.titleEn || "").trim(),
    titleTa: String(values.titleTa || "").trim(),
    notificationNumber: toNullableText(values.notificationNumber),
    notificationDate: toNullableText(values.notificationDate),
    notificationDateLabel: toNullableText(values.notificationDateLabel),
    ageCalculationDate: toNullableText(values.ageCalculationDate),
    officialSourceUrl: toNullableText(values.officialSourceUrl),
    officialSourceLabel: toNullableText(values.officialSourceLabel),
    sortOrder: Number.isInteger(Number(values.sortOrder)) ? Number(values.sortOrder) : 0,
  };
  if (!isEdit) {
    payload.examId = values.examId;
  }
  return payload;
}

export function buildPostPayload(values, { isEdit = false } = {}) {
  const payload = {
    slug: String(values.slug || "").trim(),
    titleEn: String(values.titleEn || "").trim(),
    titleTa: String(values.titleTa || "").trim(),
    educationalQualEn: toNullableText(values.educationalQualEn),
    educationalQualTa: toNullableText(values.educationalQualTa),
    minQualificationEn: toNullableText(values.minQualificationEn),
    minQualificationTa: toNullableText(values.minQualificationTa),
    eligibleCandidatesEn: toNullableText(values.eligibleCandidatesEn),
    eligibleCandidatesTa: toNullableText(values.eligibleCandidatesTa),
    physicalStandardsEn: toNullableText(values.physicalStandardsEn),
    physicalStandardsTa: toNullableText(values.physicalStandardsTa),
    otherConditionsEn: toNullableText(values.otherConditionsEn),
    otherConditionsTa: toNullableText(values.otherConditionsTa),
    officialPostUrl: toNullableText(values.officialPostUrl),
    sortOrder: Number.isInteger(Number(values.sortOrder)) ? Number(values.sortOrder) : 0,
  };
  if (!isEdit) {
    payload.notificationId = values.notificationId;
  }
  return payload;
}

function buildCategoryAgeEntry(entry) {
  const min = toNullableInt(entry?.min);
  const max = toNullableInt(entry?.max);
  const built = {};
  if (min !== null && !Number.isNaN(min)) built.min = min;
  if (max !== null && !Number.isNaN(max)) built.max = max;
  if (entry?.noUpperLimit) built.noUpperLimit = true;
  if (entry?.relaxationUnspecified) built.relaxationUnspecified = true;
  const noteEn = toNullableText(entry?.noteEn);
  const noteTa = toNullableText(entry?.noteTa);
  if (noteEn) built.noteEn = noteEn;
  if (noteTa) built.noteTa = noteTa;
  return Object.keys(built).length > 0 ? built : undefined;
}

export function buildRulePayload(values, existingRule = null) {
  const existingChecks =
    existingRule?.otherRuleChecks && typeof existingRule.otherRuleChecks === "object"
      ? existingRule.otherRuleChecks
      : {};

  const nextChecks = { ...existingChecks };
  nextChecks.needsOfficialVerification = Boolean(values.needsOfficialVerification);
  const verificationNoteEn = toNullableText(values.verificationNoteEn);
  const verificationNoteTa = toNullableText(values.verificationNoteTa);
  if (verificationNoteEn) nextChecks.verificationNoteEn = verificationNoteEn;
  else delete nextChecks.verificationNoteEn;
  if (verificationNoteTa) nextChecks.verificationNoteTa = verificationNoteTa;
  else delete nextChecks.verificationNoteTa;

  const generalEntry = buildCategoryAgeEntry(values.categoryGeneral);
  const reservedEntry = buildCategoryAgeEntry(values.categoryReserved);
  const categoryAgeRules = {};
  if (generalEntry) categoryAgeRules.general = generalEntry;
  if (reservedEntry) categoryAgeRules.reserved = reservedEntry;

  const ageMin = toNullableInt(values.ageMin);
  const ageMaxGeneral = toNullableInt(values.ageMaxGeneral);
  const minMarksGeneral = toNullableNumber(values.minMarksPercentGeneral);
  const minMarksReserved = toNullableNumber(values.minMarksPercentReserved);

  const anyOfGroups = Array.isArray(values.anyOfGroups)
    ? values.anyOfGroups.filter((group) => Array.isArray(group) && group.length > 0)
    : [];

  return {
    trackNameEn: toNullableText(values.trackNameEn),
    trackNameTa: toNullableText(values.trackNameTa),
    ageCalculationDateOverride: toNullableText(values.ageCalculationDateOverride),
    ageRuleStatus: values.ageRuleStatus || "NOT_SPECIFIED",
    ageMin: Number.isNaN(ageMin) ? null : ageMin,
    ageMaxGeneral: Number.isNaN(ageMaxGeneral) ? null : ageMaxGeneral,
    hasNoUpperAgeLimit: Boolean(values.hasNoUpperAgeLimit),
    categoryAgeRules,
    ageLimitEn: toNullableText(values.ageLimitEn),
    ageLimitTa: toNullableText(values.ageLimitTa),
    categoryRelaxationEn: toNullableText(values.categoryRelaxationEn),
    categoryRelaxationTa: toNullableText(values.categoryRelaxationTa),
    requiredEducationLevels: Array.isArray(values.requiredEducationLevels)
      ? values.requiredEducationLevels
      : [],
    higherQualificationRestricted: Boolean(values.higherQualificationRestricted),
    requiredSubjects:
      Array.isArray(values.requiredSubjects) && values.requiredSubjects.length > 0
        ? values.requiredSubjects
        : ["any"],
    minMarksPercentGeneral: Number.isNaN(minMarksGeneral) ? null : minMarksGeneral,
    minMarksPercentReserved: Number.isNaN(minMarksReserved) ? null : minMarksReserved,
    marksRuleStatus: values.marksRuleStatus || "NOT_SPECIFIED",
    requiredCertificates: {
      allOf: Array.isArray(values.requiredCertificatesAllOf)
        ? values.requiredCertificatesAllOf
        : [],
      anyOfGroups,
    },
    higherQualCannotSubstitute: Boolean(values.higherQualCannotSubstitute),
    requiresPhysicalTest: Boolean(values.requiresPhysicalTest),
    physicalRuleStatus: values.physicalRuleStatus || "NONE",
    otherRuleChecks: nextChecks,
    sortOrder: Number.isInteger(Number(values.sortOrder)) ? Number(values.sortOrder) : 1,
  };
}
