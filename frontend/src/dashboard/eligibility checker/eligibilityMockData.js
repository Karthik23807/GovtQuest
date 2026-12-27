/**
 * Mock UI fixture data for the Eligibility Checker preview.
 * NOTE: These entries are static sample data only and do not represent
 * official government recruitment rules.
 */

export const ELIGIBILITY_CATEGORIES = [
  { value: "general", labelKey: "dashboard.eligibility.form.categories.general" },
  { value: "reserved", labelKey: "dashboard.eligibility.form.categories.reserved" },
];

export const ADDITIONAL_QUALIFICATION_OPTIONS = [
  { value: "deled", labelKey: "dashboard.eligibility.form.additionalOptions.deled" },
  { value: "bed", labelKey: "dashboard.eligibility.form.additionalOptions.bed" },
  { value: "net", labelKey: "dashboard.eligibility.form.additionalOptions.net" },
  { value: "set_slet", labelKey: "dashboard.eligibility.form.additionalOptions.setSlet" },
  { value: "phd", labelKey: "dashboard.eligibility.form.additionalOptions.phd" },
];

export const TNTET_PAPER_OPTIONS = [
  { value: "paper1", labelKey: "dashboard.eligibility.form.tntetOptions.paper1" },
  { value: "paper2", labelKey: "dashboard.eligibility.form.tntetOptions.paper2" },
];

export const EMPTY_ELIGIBILITY_VALUES = Object.freeze({
  age: "",
  highestQualification: "",
  subject: "",
  marksPercentage: "",
  category: "",
  additionalQualifications: [],
  tntetPassed: [],
});

export const SAMPLE_PROFILE_DEFAULTS = Object.freeze({
  age: "24",
  highestQualification: "B.Sc Mathematics, B.Ed",
  subject: "Mathematics",
  marksPercentage: "62",
  category: "general",
  additionalQualifications: ["bed"],
  tntetPassed: [],
});

/**
 * Generates sample UI preview results from form inputs without encoding real rules.
 *
 * @param {{
 *   age: string,
 *   highestQualification: string,
 *   subject: string,
 *   marksPercentage: string,
 *   category: string,
 *   additionalQualifications: string[],
 *   tntetPassed: string[],
 * }} values
 * @returns {Array<object>}
 */
export function buildSampleEligibilityResults(values) {
  const numericAge = Number(values?.age);
  const numericMarks = Number(values?.marksPercentage);

  if (
    !Number.isFinite(numericAge) ||
    !Number.isFinite(numericMarks) ||
    numericMarks < 0 ||
    numericMarks > 100
  ) {
    return [];
  }

  // Allow users to reach the empty state organically with extreme sample inputs.
  if (numericAge < 18 || numericAge > 55 || numericMarks < 35) {
    return [];
  }

  const extraQuals = Array.isArray(values?.additionalQualifications)
    ? values.additionalQualifications
    : [];
  const tntetPapers = Array.isArray(values?.tntetPassed)
    ? values.tntetPassed
    : [];

  const hasBed = extraQuals.includes("bed");
  const hasPaper2 = tntetPapers.includes("paper2");
  const displayAge = Math.trunc(numericAge);

  const tntetCardStatus = hasBed && displayAge <= 40 ? "eligible" : "action_needed";
  const btAssistantStatus = hasBed && hasPaper2 && displayAge <= 53 ? "eligible" : "action_needed";

  return [
    {
      id: "sample-tntet-paper-2",
      boardKey: "dashboard.eligibility.sampleExams.tntetPaper2.board",
      titleKey: "dashboard.eligibility.sampleExams.tntetPaper2.title",
      status: tntetCardStatus,
      ageLimitKey: "dashboard.eligibility.sampleExams.tntetPaper2.ageLimit",
      minQualificationKey: "dashboard.eligibility.sampleExams.tntetPaper2.minQualification",
      checklistHeadingKey:
        tntetCardStatus === "eligible"
          ? "dashboard.eligibility.card.checklistsMet"
          : "dashboard.eligibility.card.checklistStatus",
      checklist: [
        {
          id: "degree-bed",
          met: hasBed,
          textKey: hasBed
            ? "dashboard.eligibility.sampleExams.tntetPaper2.checkDegreeMet"
            : "dashboard.eligibility.sampleExams.tntetPaper2.checkDegreeMissing",
        },
        {
          id: "age-limit",
          met: displayAge <= 40,
          textKey:
            displayAge <= 40
              ? "dashboard.eligibility.sampleExams.tntetPaper2.checkAgeMet"
              : "dashboard.eligibility.sampleExams.tntetPaper2.checkAgeMissing",
          params: { age: displayAge },
        },
      ],
      footerNoteKey:
        tntetCardStatus === "eligible"
          ? "dashboard.eligibility.sampleExams.tntetPaper2.footerEligible"
          : "dashboard.eligibility.sampleExams.tntetPaper2.footerAction",
      footerTone: tntetCardStatus === "eligible" ? "secondary" : "muted",
      overviewKey: "dashboard.eligibility.sampleExams.tntetPaper2.overview",
      marksNoteKey: "dashboard.eligibility.sampleExams.tntetPaper2.marksNote",
      officialNoteKey: "dashboard.eligibility.sampleExams.tntetPaper2.officialNote",
    },
    {
      id: "sample-bt-assistant",
      boardKey: "dashboard.eligibility.sampleExams.graduateTeacher.board",
      titleKey: "dashboard.eligibility.sampleExams.graduateTeacher.title",
      status: btAssistantStatus,
      ageLimitKey: "dashboard.eligibility.sampleExams.graduateTeacher.ageLimit",
      minQualificationKey: "dashboard.eligibility.sampleExams.graduateTeacher.minQualification",
      checklistHeadingKey:
        btAssistantStatus === "eligible"
          ? "dashboard.eligibility.card.checklistsMet"
          : "dashboard.eligibility.card.checklistStatus",
      checklist: [
        {
          id: "degree-age",
          met: hasBed && displayAge <= 53,
          textKey:
            hasBed && displayAge <= 53
              ? "dashboard.eligibility.sampleExams.graduateTeacher.checkCoreMet"
              : "dashboard.eligibility.sampleExams.graduateTeacher.checkCoreMissing",
        },
        {
          id: "tntet-paper2",
          met: hasPaper2,
          textKey: hasPaper2
            ? "dashboard.eligibility.sampleExams.graduateTeacher.checkPaper2Met"
            : "dashboard.eligibility.sampleExams.graduateTeacher.checkPaper2Missing",
        },
      ],
      footerNoteKey:
        btAssistantStatus === "eligible"
          ? "dashboard.eligibility.sampleExams.graduateTeacher.footerEligible"
          : "dashboard.eligibility.sampleExams.graduateTeacher.footerAction",
      footerTone: btAssistantStatus === "eligible" ? "secondary" : "muted",
      overviewKey: "dashboard.eligibility.sampleExams.graduateTeacher.overview",
      marksNoteKey: "dashboard.eligibility.sampleExams.graduateTeacher.marksNote",
      officialNoteKey: "dashboard.eligibility.sampleExams.graduateTeacher.officialNote",
    },
  ];
}
