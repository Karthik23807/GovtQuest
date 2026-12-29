const {
  CERTIFICATE_OPTIONS,
  DATA_AVAILABILITY,
  EDUCATION_LEVELS,
  EDUCATION_RANK_BY_VALUE,
  ELIGIBILITY_RESULT_STATUSES,
  MARKS_RULE_STATUSES,
  NOT_SPECIFIED_TEXT,
  PHYSICAL_RULE_STATUSES,
  RECORD_STATUSES,
  AGE_RULE_STATUSES,
  SUBJECT_OPTIONS,
  TNTET_PAPER_OPTIONS,
} = require('./eligibility.constants');

const EDUCATION_LABELS = new Map(EDUCATION_LEVELS.map((item) => [item.value, item]));
const SUBJECT_LABELS = new Map(SUBJECT_OPTIONS.map((item) => [item.value, item]));
const CERTIFICATE_LABELS = new Map([
  ...CERTIFICATE_OPTIONS.map((item) => [item.value, item]),
  ...TNTET_PAPER_OPTIONS.map((item) => [`tntet_${item.value}`, item]),
]);

function displayValueOrNotSpecified(value) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return { ...NOT_SPECIFIED_TEXT };
  }
  return value;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidEligibilityRule(rule) {
  if (!rule || typeof rule !== 'object') return false;
  if (!AGE_RULE_STATUSES.includes(rule.ageRuleStatus)) return false;
  if (!MARKS_RULE_STATUSES.includes(rule.marksRuleStatus)) return false;
  if (!PHYSICAL_RULE_STATUSES.includes(rule.physicalRuleStatus)) return false;
  if (!isPlainObject(rule.categoryAgeRules)) return false;
  if (!Array.isArray(rule.requiredEducationLevels)) return false;
  if (!Array.isArray(rule.requiredSubjects)) return false;
  if (!isPlainObject(rule.requiredCertificates)) return false;
  if (!Array.isArray(rule.requiredCertificates.allOf)) return false;
  if (!Array.isArray(rule.requiredCertificates.anyOfGroups)) return false;
  if (!isPlainObject(rule.otherRuleChecks)) return false;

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

  for (const field of ['minMarksPercentGeneral', 'minMarksPercentReserved']) {
    const raw = rule[field];
    if (raw !== null && raw !== undefined) {
      const numeric = Number(raw);
      if (!Number.isFinite(numeric) || numeric < 0 || numeric > 100) {
        return false;
      }
    }
  }

  return true;
}

function getPublishableRules(post) {
  const rules = Array.isArray(post?.eligibilityRules) ? post.eligibilityRules : [];
  return rules.filter(
    (rule) =>
      rule.status === RECORD_STATUSES.PUBLISHED
      && !rule.archivedAt
      && isValidEligibilityRule(rule),
  );
}

function isValidOfficialSourceUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    return Boolean(parsed.hostname && parsed.hostname.includes('.'));
  } catch {
    return false;
  }
}

function canPublishPost(post, { requireOfficialSourceUrl = false } = {}) {
  const notification = post?.notification;
  const exam = notification?.exam;

  if (!exam || exam.status !== RECORD_STATUSES.PUBLISHED || exam.archivedAt) {
    return { ok: false, reason: 'Parent exam must be published and not archived.' };
  }
  if (exam.dataAvailability !== DATA_AVAILABILITY.AVAILABLE) {
    return { ok: false, reason: 'Cannot publish posts when board data is marked not available.' };
  }
  if (!notification || notification.status !== RECORD_STATUSES.PUBLISHED || notification.archivedAt) {
    return { ok: false, reason: 'Parent notification must be published and not archived.' };
  }
  if (!post || post.archivedAt) {
    return { ok: false, reason: 'Archived posts cannot be published.' };
  }

  const allRules = Array.isArray(post?.eligibilityRules) ? post.eligibilityRules : [];
  const validUnarchivedRules = allRules.filter(
    (rule) => !rule.archivedAt && isValidEligibilityRule(rule),
  );
  if (validUnarchivedRules.length === 0) {
    return { ok: false, reason: 'Post requires at least one valid, non-archived eligibility rule before publishing.' };
  }

  if (requireOfficialSourceUrl) {
    const sourceUrl = post.officialPostUrl || notification.officialSourceUrl;
    if (!isValidOfficialSourceUrl(sourceUrl)) {
      return { ok: false, reason: 'A verified official source URL is required before publishing this post.' };
    }
  }

  const unverifiedRule = validUnarchivedRules.find(
    (rule) => rule?.otherRuleChecks?.needsOfficialVerification === true,
  );
  if (unverifiedRule) {
    const note = unverifiedRule.otherRuleChecks?.verificationNoteEn
      || 'A rule on this post is flagged for official verification.';
    return {
      ok: false,
      code: 'OFFICIAL_VERIFICATION_REQUIRED',
      reason: `Official verification required before publishing: ${note}`,
    };
  }

  return { ok: true };
}

function isPostVisibleToUsers(post) {
  const notification = post?.notification;
  const exam = notification?.exam;
  if (!exam || exam.status !== RECORD_STATUSES.PUBLISHED || exam.archivedAt) return false;
  if (exam.dataAvailability !== DATA_AVAILABILITY.AVAILABLE) return false;
  if (!notification || notification.status !== RECORD_STATUSES.PUBLISHED || notification.archivedAt) {
    return false;
  }
  if (!post || post.status !== RECORD_STATUSES.PUBLISHED || post.archivedAt) return false;

  return getPublishableRules(post).length > 0;
}

function parseIsoUtcDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year
      || date.getUTCMonth() !== month - 1
      || date.getUTCDate() !== day
    ) {
      return null;
    }
    return date;
  }
  return null;
}

function calculateAgeOnDate(dateOfBirth, referenceDate) {
  const dob = parseIsoUtcDate(dateOfBirth);
  const calc = parseIsoUtcDate(referenceDate);
  if (!dob || !calc) return null;

  let years = calc.getUTCFullYear() - dob.getUTCFullYear();
  const calcMonth = calc.getUTCMonth();
  const dobMonth = dob.getUTCMonth();
  if (calcMonth < dobMonth || (calcMonth === dobMonth && calc.getUTCDate() < dob.getUTCDate())) {
    years -= 1;
  }
  return years;
}

function buildCombinedCertificateSet(input) {
  const certs = new Set(Array.isArray(input.certificates) ? input.certificates : []);
  const tntet = Array.isArray(input.tntetPassed) ? input.tntetPassed : [];
  for (const paper of tntet) {
    certs.add(`tntet_${paper}`);
  }
  return certs;
}

function formatCertificateNames(keys, lang = 'en') {
  return keys.map((key) => {
    const found = CERTIFICATE_LABELS.get(key);
    if (!found) return key;
    return lang === 'ta' ? found.labelTa : found.labelEn;
  });
}

function formatEducationLevels(levels, lang = 'en') {
  return levels.map((level) => {
    const found = EDUCATION_LABELS.get(level);
    if (!found) return level;
    return lang === 'ta' ? found.labelTa : found.labelEn;
  });
}

function formatSubjects(subjects, lang = 'en') {
  return subjects.map((subject) => {
    const found = SUBJECT_LABELS.get(subject);
    if (!found) return subject;
    return lang === 'ta' ? found.labelTa : found.labelEn;
  });
}

function evaluateAgeAgainstRule({ input, rule, notification }) {
  const effectiveAgeCalcDate = rule.ageCalculationDateOverride || notification?.ageCalculationDate || null;
  let resolvedAge = Number.isInteger(input.age) ? input.age : null;

  if (input.dateOfBirth) {
    if (!effectiveAgeCalcDate) {
      return {
        outcome: 'indeterminate',
        resolvedAge: null,
        missingRule: 'ageCalculationDate',
        item: {
          id: 'age',
          outcome: 'indeterminate',
          textEn: 'Age calculation date is not specified; exact age from date of birth cannot be determined.',
          textTa: 'வயது கணக்கீட்டு தேதி குறிப்பிடப்படவில்லை; பிறந்த தேதியிலிருந்து துல்லியமான வயதைத் தீர்மானிக்க முடியவில்லை.',
        },
      };
    }
    resolvedAge = calculateAgeOnDate(input.dateOfBirth, effectiveAgeCalcDate);
    if (resolvedAge === null || resolvedAge < 0) {
      return {
        outcome: 'fail',
        resolvedAge,
        item: {
          id: 'age',
          outcome: 'fail',
          textEn: 'Calculated age on the cutoff date is invalid for this post.',
          textTa: 'வயது கணக்கீட்டு தேதியின்படி வயது இந்தப் பதவிக்கு செல்லுபடியாகாது.',
        },
      };
    }
  }

  if (resolvedAge === null) {
    return {
      outcome: 'indeterminate',
      resolvedAge: null,
      missingRule: 'ageInput',
      item: {
        id: 'age',
        outcome: 'indeterminate',
        textEn: 'Age could not be determined.',
        textTa: 'வயதைத் தீர்மானிக்க முடியவில்லை.',
      },
    };
  }

  if (rule.ageRuleStatus === 'NOTIFICATION_SPECIFIC' || rule.ageRuleStatus === 'NOT_SPECIFIED') {
    return {
      outcome: 'indeterminate',
      resolvedAge,
      missingRule: 'ageLimit',
      item: {
        id: 'age',
        outcome: 'indeterminate',
        textEn: `Age limit is not specified / notification-specific (your age: ${resolvedAge} yrs).`,
        textTa: `வயது வரம்பு குறிப்பிடப்படவில்லை / அறிவிப்புக்கு உட்பட்டது (உங்கள் வயது: ${resolvedAge} ஆண்டுகள்).`,
      },
    };
  }

  const categoryRule = rule.categoryAgeRules?.[input.category] || {};
  const minAge = categoryRule.min ?? rule.ageMin ?? null;
  const maxAge = categoryRule.max ?? (input.category === 'general' ? rule.ageMaxGeneral : null);
  const noUpperLimit = Boolean(categoryRule.noUpperLimit || rule.hasNoUpperAgeLimit);

  if (minAge !== null && resolvedAge < minAge) {
    return {
      outcome: 'fail',
      resolvedAge,
      item: {
        id: 'age',
        outcome: 'fail',
        textEn: `Age ${resolvedAge} is below the minimum requirement of ${minAge} years.`,
        textTa: `வயது ${resolvedAge} என்பது குறைந்தபட்ச வரம்பான ${minAge} ஆண்டுகளுக்குக் குறைவாக உள்ளது.`,
      },
    };
  }

  if (!noUpperLimit && maxAge !== null && resolvedAge > maxAge) {
    return {
      outcome: 'fail',
      resolvedAge,
      item: {
        id: 'age',
        outcome: 'fail',
        textEn: `Age ${resolvedAge} exceeds the maximum limit of ${maxAge} years (${input.category} category).`,
        textTa: `வயது ${resolvedAge} என்பது அதிகபட்ச வரம்பான ${maxAge} ஆண்டுகளை மீறுகிறது.`,
      },
    };
  }

  if (rule.ageRuleStatus === 'MIN_ONLY') {
    const postDependentMin = categoryRule.postDependentMin ?? rule.otherRuleChecks?.postDependentMinAge ?? null;
    if (postDependentMin !== null && resolvedAge < postDependentMin) {
      return {
        outcome: 'indeterminate',
        resolvedAge,
        missingRule: 'postDependentMinAge',
        item: {
          id: 'age',
          outcome: 'indeterminate',
          textEn: `Age ${resolvedAge} meets 18 yrs minimum, but some posts require ${postDependentMin} yrs and upper age limit is not specified.`,
          textTa: `வயது ${resolvedAge} குறைந்தபட்சம் 18 ஆண்டுகளைப் பூர்த்தி செய்கிறது; ஆனால் சில பதவிகளுக்கு ${postDependentMin} ஆண்டுகள் தேவை மற்றும் உச்ச வரம்பு குறிப்பிடப்படவில்லை.`,
        },
      };
    }

    return {
      outcome: 'indeterminate',
      resolvedAge,
      missingRule: 'upperAgeLimit',
      item: {
        id: 'age',
        outcome: 'indeterminate',
        textEn: `Minimum age ${minAge} yrs met (${resolvedAge} yrs), but upper age limit / category relaxation is not specified.`,
        textTa: `குறைந்தபட்ச வயது ${minAge} பூர்த்தி (${resolvedAge} ஆண்டுகள்), ஆனால் உச்ச வயது வரம்பு / இடஒதுக்கீடு தளர்வு குறிப்பிடப்படவில்லை.`,
      },
    };
  }

  if (!noUpperLimit && maxAge === null) {
    if (input.category === 'reserved' && rule.ageMaxGeneral !== null && resolvedAge <= rule.ageMaxGeneral) {
      return {
        outcome: 'pass',
        resolvedAge,
        item: {
          id: 'age',
          outcome: 'pass',
          textEn: `Age ${resolvedAge} is within the general limit (${minAge ?? '—'}–${rule.ageMaxGeneral} yrs); reserved relaxation not specified.`,
          textTa: `வயது ${resolvedAge} பொது வரம்பிற்குள் (${minAge ?? '—'}–${rule.ageMaxGeneral} ஆண்டுகள்) உள்ளது; இடஒதுக்கீடு தளர்வு குறிப்பிடப்படவில்லை.`,
        },
      };
    }

    return {
      outcome: 'indeterminate',
      resolvedAge,
      missingRule: 'categoryAgeRelaxation',
      item: {
        id: 'age',
        outcome: 'indeterminate',
        textEn: `Category-wise age relaxation limit is not specified for age ${resolvedAge}.`,
        textTa: `வயது ${resolvedAge} என்பதற்கான பிரிவு வாரியான வயது தளர்வு வரம்பு குறிப்பிடப்படவில்லை.`,
      },
    };
  }

  const rangeSummaryEn = noUpperLimit
    ? `Minimum ${minAge} yrs met (no upper age limit specified; current: ${resolvedAge} yrs).`
    : minAge !== null
      ? `Age ${resolvedAge} is within ${minAge}–${maxAge} yrs.`
      : `Age ${resolvedAge} is within maximum limit of ${maxAge} yrs.`;
  const rangeSummaryTa = noUpperLimit
    ? `குறைந்தபட்ச வயது ${minAge} பூர்த்தி (உச்ச வரம்பு குறிப்பிடப்படவில்லை; தற்போதைய வயது: ${resolvedAge} ஆண்டுகள்).`
    : minAge !== null
      ? `வயது ${resolvedAge} என்பது ${minAge}–${maxAge} ஆண்டுகளுக்குள் உள்ளது.`
      : `வயது ${resolvedAge} என்பது அதிகபட்ச வரம்பான ${maxAge} ஆண்டுகளுக்குள் உள்ளது.`;

  return {
    outcome: 'pass',
    resolvedAge,
    item: {
      id: 'age',
      outcome: 'pass',
      textEn: rangeSummaryEn,
      textTa: rangeSummaryTa,
    },
  };
}

function evaluateEducationAgainstRule({ input, rule, certSet }) {
  const educationRuleStatus = rule.otherRuleChecks?.educationRuleStatus;
  if (educationRuleStatus === 'NOTIFICATION_SPECIFIC') {
    return {
      outcome: 'indeterminate',
      missingRule: 'educationalQualification',
      item: {
        id: 'education',
        outcome: 'indeterminate',
        textEn: 'Educational qualification depends on the specific notification.',
        textTa: 'கல்வித் தகுதி குறிப்பிட்ட அறிவிப்பைப் பொறுத்தது.',
      },
    };
  }

  if (rule.higherQualCannotSubstitute) {
    const anyGroups = Array.isArray(rule.requiredCertificates?.anyOfGroups)
      ? rule.requiredCertificates.anyOfGroups
      : [];
    const requiredTradeGroup = anyGroups[0] || [];
    const hasTradeCert = requiredTradeGroup.some((cert) => certSet.has(cert));

    if (!hasTradeCert) {
      return {
        outcome: 'fail',
        item: {
          id: 'education',
          outcome: 'fail',
          textEn: 'Prescribed ITI / NTC / NAC electrical trade certificate is required; higher qualification alone does not replace it.',
          textTa: 'பரிந்துரைக்கப்பட்ட ITI / NTC / NAC மின் தொழில் சான்றிதழ் அவசியம்; உயர் கல்வித் தகுதி மட்டும் அதற்கு மாற்றாகாது.',
        },
      };
    }

    return {
      outcome: 'pass',
      item: {
        id: 'education',
        outcome: 'pass',
        textEn: 'Prescribed ITI / NTC / NAC trade qualification met.',
        textTa: 'பரிந்துரைக்கப்பட்ட ITI / NTC / NAC தொழில் தகுதி பூர்த்தி செய்யப்பட்டுள்ளது.',
      },
    };
  }

  const requiredLevels = Array.isArray(rule.requiredEducationLevels) ? rule.requiredEducationLevels : [];
  if (requiredLevels.length === 0) {
    return {
      outcome: 'indeterminate',
      missingRule: 'educationalQualification',
      item: {
        id: 'education',
        outcome: 'indeterminate',
        textEn: 'Required education level is not specified.',
        textTa: 'தேவையான கல்வித் தகுதி குறிப்பிடப்படவில்லை.',
      },
    };
  }

  if (!requiredLevels.includes(input.educationLevel)) {
    const labelsEn = formatEducationLevels(requiredLevels, 'en').join(' / ');
    const labelsTa = formatEducationLevels(requiredLevels, 'ta').join(' / ');
    return {
      outcome: 'fail',
      item: {
        id: 'education',
        outcome: 'fail',
        textEn: `Required qualification: ${labelsEn}.`,
        textTa: `தேவையான கல்வித் தகுதி: ${labelsTa}.`,
      },
    };
  }

  if (rule.higherQualificationRestricted) {
    const inputRank = EDUCATION_RANK_BY_VALUE[input.educationLevel] ?? 0;
    if (inputRank > (EDUCATION_RANK_BY_VALUE.sslc_10th ?? 1)) {
      return {
        outcome: 'indeterminate',
        missingRule: 'higherQualificationRestriction',
        item: {
          id: 'education',
          outcome: 'indeterminate',
          textEn: '10th/SSLC requirement met, but the 2025 notification includes restrictions on higher educational qualifications.',
          textTa: '10-ஆம் வகுப்பு / SSLC தகுதி பூர்த்தி; ஆனால் 2025 அறிவிப்பில் உயர் கல்வித் தகுதி கொண்டவர்களுக்கான கட்டுப்பாடுகள் உள்ளன.',
        },
      };
    }
  }

  return {
    outcome: 'pass',
    item: {
      id: 'education',
      outcome: 'pass',
      textEn: `Educational qualification met (${EDUCATION_LABELS.get(input.educationLevel)?.labelEn || input.educationLevel}).`,
      textTa: `கல்வித் தகுதி பூர்த்தி (${EDUCATION_LABELS.get(input.educationLevel)?.labelTa || input.educationLevel}).`,
    },
  };
}

function evaluateSubjectAgainstRule({ input, rule }) {
  const requiredSubjects = Array.isArray(rule.requiredSubjects) ? rule.requiredSubjects : [];
  const subjectRuleStatus = rule.otherRuleChecks?.subjectRuleStatus;

  if (requiredSubjects.includes('any')) {
    return {
      outcome: 'pass',
      item: {
        id: 'subject',
        outcome: 'pass',
        textEn: 'Open to graduates / candidates from any relevant stream.',
        textTa: 'எந்தவொரு அங்கீகரிக்கப்பட்ட பிரிவுத் தேர்வர்களும் விண்ணப்பிக்கலாம்.',
      },
    };
  }

  if (subjectRuleStatus === 'NOTIFICATION_SPECIFIC' || requiredSubjects.includes('post_specific')) {
    return {
      outcome: 'indeterminate',
      missingRule: 'subjectRequirement',
      item: {
        id: 'subject',
        outcome: 'indeterminate',
        textEn: 'Specific subject / discipline depends on the recruitment notification.',
        textTa: 'குறிப்பிட்ட பாடம் / பிரிவு ஆட்சேர்ப்பு அறிவிப்பைப் பொறுத்தது.',
      },
    };
  }

  if (subjectRuleStatus === 'VACANCY_DEPENDENT') {
    if (!requiredSubjects.includes(input.subject)) {
      return {
        outcome: 'fail',
        item: {
          id: 'subject',
          outcome: 'fail',
          textEn: 'Subject does not match the listed disciplines for this track.',
          textTa: 'இந்தப் பிரிவுக்கான பட்டியலிடப்பட்ட பாடங்களுடன் உங்கள் பாடம் பொருந்தவில்லை.',
        },
      };
    }
    return {
      outcome: 'indeterminate',
      missingRule: 'vacancySubjectRequirement',
      item: {
        id: 'subject',
        outcome: 'indeterminate',
        textEn: 'Discipline matches broad group, but exact eligibility depends on notified vacancies.',
        textTa: 'பிரிவு பொருந்துகிறது; ஆனால் துல்லியமான தகுதி அறிவிக்கப்படும் காலிப்பணியிடங்களைப் பொறுத்தது.',
      },
    };
  }

  if (requiredSubjects.length === 0) {
    return {
      outcome: 'indeterminate',
      missingRule: 'subjectRequirement',
      item: {
        id: 'subject',
        outcome: 'indeterminate',
        textEn: 'Subject requirement is not specified.',
        textTa: 'பாடத் தேவை குறிப்பிடப்படவில்லை.',
      },
    };
  }

  if (!requiredSubjects.includes(input.subject)) {
    if (rule.otherRuleChecks?.openEndedSubjectList && (input.subject === 'other' || input.subject === 'arts' || input.subject === 'science')) {
      return {
        outcome: 'indeterminate',
        missingRule: 'subjectRequirement',
        item: {
          id: 'subject',
          outcome: 'indeterminate',
          textEn: 'Listed subjects include Tamil, English, Maths, Physics, Chemistry, Commerce, Computer Science and others; confirm subject in notification.',
          textTa: 'பட்டியலிடப்பட்ட பாடங்கள் மற்றும் பிற பாடங்களுக்கான விவரத்தை அறிவிப்பில் உறுதிப்படுத்தவும்.',
        },
      };
    }

    const allowedEn = formatSubjects(requiredSubjects, 'en').join(', ');
    const allowedTa = formatSubjects(requiredSubjects, 'ta').join(', ');
    return {
      outcome: 'fail',
      item: {
        id: 'subject',
        outcome: 'fail',
        textEn: `Required discipline: ${allowedEn}.`,
        textTa: `தேவையான பாடம் / பிரிவு: ${allowedTa}.`,
      },
    };
  }

  return {
    outcome: 'pass',
    item: {
      id: 'subject',
      outcome: 'pass',
      textEn: `Subject / discipline met (${SUBJECT_LABELS.get(input.subject)?.labelEn || input.subject}).`,
      textTa: `பாடம் / பிரிவு பூர்த்தி (${SUBJECT_LABELS.get(input.subject)?.labelTa || input.subject}).`,
    },
  };
}

function evaluateMarksAgainstRule({ input, rule }) {
  if (rule.marksRuleStatus === 'NOT_SPECIFIED') {
    return null;
  }

  const minGeneral = rule.minMarksPercentGeneral !== null && rule.minMarksPercentGeneral !== undefined
    ? Number(rule.minMarksPercentGeneral)
    : null;
  const minReserved = rule.minMarksPercentReserved !== null && rule.minMarksPercentReserved !== undefined
    ? Number(rule.minMarksPercentReserved)
    : null;

  if (input.category === 'general') {
    if (minGeneral === null) return null;
    if (input.marksPercentage < minGeneral) {
      return {
        outcome: 'fail',
        item: {
          id: 'marks',
          outcome: 'fail',
          textEn: `Marks ${input.marksPercentage}% are below the required ${minGeneral}%.`,
          textTa: `மதிப்பெண் ${input.marksPercentage}% தேவையான ${minGeneral}%-ஐ விட குறைவாக உள்ளது.`,
        },
      };
    }
    return {
      outcome: 'pass',
      item: {
        id: 'marks',
        outcome: 'pass',
        textEn: `Marks requirement met (${input.marksPercentage}% >= ${minGeneral}%).`,
        textTa: `மதிப்பெண் தகுதி பூர்த்தி (${input.marksPercentage}% >= ${minGeneral}%).`,
      },
    };
  }

  if (minReserved !== null) {
    if (input.marksPercentage < minReserved) {
      return {
        outcome: 'fail',
        item: {
          id: 'marks',
          outcome: 'fail',
          textEn: `Marks ${input.marksPercentage}% are below the required ${minReserved}%.`,
          textTa: `மதிப்பெண் ${input.marksPercentage}% தேவையான ${minReserved}%-ஐ விட குறைவாக உள்ளது.`,
        },
      };
    }
    return {
      outcome: 'pass',
      item: {
        id: 'marks',
        outcome: 'pass',
        textEn: `Marks requirement met (${input.marksPercentage}% >= ${minReserved}%).`,
        textTa: `மதிப்பெண் தகுதி பூர்த்தி (${input.marksPercentage}% >= ${minReserved}%).`,
      },
    };
  }

  if (rule.marksRuleStatus === 'RELAXATION_UNSPECIFIED' && minGeneral !== null) {
    if (input.marksPercentage >= minGeneral) {
      return {
        outcome: 'pass',
        item: {
          id: 'marks',
          outcome: 'pass',
          textEn: `Marks requirement met (${input.marksPercentage}% >= ${minGeneral}%).`,
          textTa: `மதிப்பெண் தகுதி பூர்த்தி (${input.marksPercentage}% >= ${minGeneral}%).`,
        },
      };
    }
    return {
      outcome: 'indeterminate',
      missingRule: 'reservedMarksRelaxation',
      item: {
        id: 'marks',
        outcome: 'indeterminate',
        textEn: `Marks ${input.marksPercentage}% are below ${minGeneral}%, and category relaxation percentage is not specified.`,
        textTa: `மதிப்பெண் ${input.marksPercentage}% என்பது ${minGeneral}%-க்கு கீழ் உள்ளது; இடஒதுக்கீடு தளர்வு சதவீதம் குறிப்பிடப்படவில்லை.`,
      },
    };
  }

  return null;
}

function evaluateCertificatesAgainstRule({ rule, certSet }) {
  const results = [];
  const allOf = Array.isArray(rule.requiredCertificates?.allOf)
    ? rule.requiredCertificates.allOf
    : [];
  const anyOfGroups = Array.isArray(rule.requiredCertificates?.anyOfGroups)
    ? rule.requiredCertificates.anyOfGroups
    : [];

  for (const requiredCert of allOf) {
    const labelEn = CERTIFICATE_LABELS.get(requiredCert)?.labelEn || requiredCert;
    const labelTa = CERTIFICATE_LABELS.get(requiredCert)?.labelTa || requiredCert;
    if (certSet.has(requiredCert)) {
      results.push({
        outcome: 'pass',
        item: {
          id: `cert-${requiredCert}`,
          outcome: 'pass',
          textEn: `Required credential met: ${labelEn}.`,
          textTa: `தேவையான சான்றிதழ் பூர்த்தி: ${labelTa}.`,
        },
      });
    } else {
      results.push({
        outcome: 'fail',
        item: {
          id: `cert-${requiredCert}`,
          outcome: 'fail',
          textEn: `Missing required credential: ${labelEn}.`,
          textTa: `விடுபட்ட சான்றிதழ் / தகுதி: ${labelTa}.`,
        },
      });
    }
  }

  anyOfGroups.forEach((group, index) => {
    if (!Array.isArray(group) || group.length === 0) return;
    if (rule.higherQualCannotSubstitute && index === 0) {
      // Already evaluated in evaluateEducationAgainstRule when trade certificate cannot be replaced.
      return;
    }

    const matched = group.some((cert) => certSet.has(cert));
    const namesEn = formatCertificateNames(group, 'en').join(' / ');
    const namesTa = formatCertificateNames(group, 'ta').join(' / ');

    results.push({
      outcome: matched ? 'pass' : 'fail',
      item: {
        id: `cert-group-${index}`,
        outcome: matched ? 'pass' : 'fail',
        textEn: matched
          ? `Required credential met (${namesEn}).`
          : `Missing one of required credentials: ${namesEn}.`,
        textTa: matched
          ? `தேவையான சான்றிதழ் பூர்த்தி (${namesTa}).`
          : `பின்வருவனவற்றில் ஒன்று தேவை: ${namesTa}.`,
      },
    });
  });

  return results;
}

function evaluateTrack(input, post, rule) {
  const certSet = buildCombinedCertificateSet(input);
  const checklist = [];
  const missingRules = [];

  const ageCheck = evaluateAgeAgainstRule({ input, rule, notification: post.notification });
  checklist.push(ageCheck.item);
  if (ageCheck.missingRule) missingRules.push(ageCheck.missingRule);

  const educationCheck = evaluateEducationAgainstRule({ input, rule, certSet });
  checklist.push(educationCheck.item);
  if (educationCheck.missingRule) missingRules.push(educationCheck.missingRule);

  const subjectCheck = evaluateSubjectAgainstRule({ input, rule });
  checklist.push(subjectCheck.item);
  if (subjectCheck.missingRule) missingRules.push(subjectCheck.missingRule);

  const marksCheck = evaluateMarksAgainstRule({ input, rule });
  if (marksCheck) {
    checklist.push(marksCheck.item);
    if (marksCheck.missingRule) missingRules.push(marksCheck.missingRule);
  }

  const certChecks = evaluateCertificatesAgainstRule({ rule, certSet });
  for (const certResult of certChecks) {
    checklist.push(certResult.item);
    if (certResult.missingRule) missingRules.push(certResult.missingRule);
  }

  if (rule.otherRuleChecks?.requiresNotificationSpecificCheck) {
    missingRules.push('notificationSpecificConditions');
    checklist.push({
      id: 'notification-specific',
      outcome: 'indeterminate',
      textEn: rule.otherRuleChecks.noteEn || 'Additional notification-specific conditions apply and are not fully listed here.',
      textTa: rule.otherRuleChecks.noteTa || 'அறிவிப்பு சார்ந்த கூடுதல் நிபந்தனைகள் பொருந்தும்.',
    });
  }

  const requiredSelectionTests = [];

  if (rule.requiresPhysicalTest) {
    const testTextEn = post.physicalStandardsEn
      ? `Physical / medical test still required: ${post.physicalStandardsEn}`
      : 'Physical / medical fitness tests are still required during recruitment selection.';
    const testTextTa = post.physicalStandardsTa
      ? `உடற்தகுதி / மருத்துவத் தேர்வு இன்னும் அவசியம்: ${post.physicalStandardsTa}`
      : 'தேர்வுச் செயல்பாட்டின் போது உடற்தகுதி / மருத்துவத் தேர்வுகள் இன்னும் அவசியம்.';
    const stageItem = {
      id: 'physical-stage',
      outcome: 'info',
      textEn: testTextEn,
      textTa: testTextTa,
    };
    checklist.push(stageItem);
    requiredSelectionTests.push({
      type: 'physical_test',
      textEn: testTextEn,
      textTa: testTextTa,
    });
  }

  if (rule.otherRuleChecks?.selectionStageNoteEn) {
    const stageTextEn = `Later-stage test still required: ${rule.otherRuleChecks.selectionStageNoteEn}`;
    const stageTextTa = rule.otherRuleChecks.selectionStageNoteTa
      ? `அடுத்த கட்டத் தேர்வு இன்னும் அவசியம்: ${rule.otherRuleChecks.selectionStageNoteTa}`
      : 'அடுத்த கட்டத் தேர்வு மற்றும் பிற தேர்வு நிபந்தனைகள் இன்னும் அவசியம்.';
    checklist.push({
      id: 'selection-stage-test',
      outcome: 'info',
      textEn: stageTextEn,
      textTa: stageTextTa,
    });
    requiredSelectionTests.push({
      type: 'later_stage_test',
      textEn: stageTextEn,
      textTa: stageTextTa,
    });
  }

  const hasFail = checklist.some((item) => item.outcome === 'fail');
  const hasIndeterminate = checklist.some((item) => item.outcome === 'indeterminate');

  let status = ELIGIBILITY_RESULT_STATUSES.ELIGIBLE;
  if (hasFail) {
    status = ELIGIBILITY_RESULT_STATUSES.NOT_ELIGIBLE;
  } else if (hasIndeterminate) {
    status = ELIGIBILITY_RESULT_STATUSES.CANNOT_DETERMINE;
  }

  return {
    ruleId: rule.id,
    trackNameEn: rule.trackNameEn || null,
    trackNameTa: rule.trackNameTa || null,
    status,
    resolvedAge: ageCheck.resolvedAge,
    missingRules: [...new Set(missingRules)],
    requiredSelectionTests,
    checklist,
  };
}

function buildResultSummary(status, requiredSelectionTests) {
  if (status === ELIGIBILITY_RESULT_STATUSES.ELIGIBLE) {
    if (requiredSelectionTests.length > 0) {
      return {
        en: 'Eligible based on published criteria, but physical or later-stage qualifying tests are still required.',
        ta: 'வெளியிடப்பட்ட விதிகளின்படி தகுதியானது; ஆனால் உடற்தகுதி அல்லது அடுத்த கட்டத் தகுதித் தேர்வுகள் இன்னும் அவசியம்.',
      };
    }
    return {
      en: 'Eligible based on published criteria.',
      ta: 'வெளியிடப்பட்ட விதிகளின்படி தகுதியானது.',
    };
  }
  if (status === ELIGIBILITY_RESULT_STATUSES.NOT_ELIGIBLE) {
    return {
      en: 'Not eligible based on published criteria.',
      ta: 'வெளியிடப்பட்ட விதிகளின்படி தகுதியற்றது.',
    };
  }
  return {
    en: 'Cannot determine — one or more required rules or age calculation dates are missing or notification-specific.',
    ta: 'தீர்மானிக்க முடியவில்லை — தேவையான விதிகள் அல்லது வயது கணக்கீட்டு தேதி குறிப்பிடப்படவில்லை / அறிவிப்புக்கு உட்பட்டது.',
  };
}

function statusPriority(status) {
  if (status === ELIGIBILITY_RESULT_STATUSES.ELIGIBLE) return 3;
  if (status === ELIGIBILITY_RESULT_STATUSES.CANNOT_DETERMINE) return 2;
  return 1;
}

function evaluatePostEligibility(input, post) {
  const exam = post?.notification?.exam;
  if (exam?.dataAvailability === DATA_AVAILABILITY.NOT_AVAILABLE) {
    return {
      postId: post?.id ?? null,
      status: ELIGIBILITY_RESULT_STATUSES.CANNOT_DETERMINE,
      reasonCode: 'BOARD_DATA_NOT_AVAILABLE',
      resultSummary: {
        en: 'Data not yet available for this board.',
        ta: 'இந்த வாரியத்திற்கான தரவு இன்னும் கிடைக்கவில்லை.',
      },
      missingRules: ['boardData'],
      requiredSelectionTests: [],
      checklist: [
        {
          id: 'board-availability',
          outcome: 'indeterminate',
          textEn: 'Data not yet available for this board.',
          textTa: 'இந்த வாரியத்திற்கான தரவு இன்னும் கிடைக்கவில்லை.',
        },
      ],
      trackResults: [],
    };
  }

  const publishableRules = getPublishableRules(post);
  if (!isPostVisibleToUsers(post) || publishableRules.length === 0) {
    return {
      postId: post?.id ?? null,
      status: ELIGIBILITY_RESULT_STATUSES.CANNOT_DETERMINE,
      reasonCode: 'POST_NOT_PUBLISHED',
      resultSummary: {
        en: 'This post is not published with an active eligibility rule.',
        ta: 'இந்தப் பதவிக்கான தகுதி விதி இன்னும் வெளியிடப்படவில்லை.',
      },
      missingRules: ['publishedRule'],
      requiredSelectionTests: [],
      checklist: [
        {
          id: 'publication',
          outcome: 'indeterminate',
          textEn: 'This post is not published with an active eligibility rule.',
          textTa: 'இந்தப் பதவிக்கான தகுதி விதி இன்னும் வெளியிடப்படவில்லை.',
        },
      ],
      trackResults: [],
    };
  }

  const trackResults = publishableRules.map((rule) => evaluateTrack(input, post, rule));
  const bestTrack = [...trackResults].sort(
    (left, right) => statusPriority(right.status) - statusPriority(left.status),
  )[0];

  return {
    postId: post.id,
    postSlug: post.slug,
    board: exam.board,
    status: bestTrack.status,
    resultSummary: buildResultSummary(bestTrack.status, bestTrack.requiredSelectionTests),
    resolvedAge: bestTrack.resolvedAge,
    selectedTrack: bestTrack.trackNameEn
      ? { en: bestTrack.trackNameEn, ta: bestTrack.trackNameTa }
      : null,
    missingRules: bestTrack.missingRules,
    requiredSelectionTests: bestTrack.requiredSelectionTests,
    checklist: bestTrack.checklist,
    trackResults,
  };
}

module.exports = {
  calculateAgeOnDate,
  canPublishPost,
  displayValueOrNotSpecified,
  evaluatePostEligibility,
  evaluateTrack,
  getPublishableRules,
  isPostVisibleToUsers,
  isValidEligibilityRule,
  isValidOfficialSourceUrl,
  parseIsoUtcDate,
};
