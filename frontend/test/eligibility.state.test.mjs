import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_ELIGIBILITY_OPTIONS,
  EMPTY_ELIGIBILITY_VALUES,
  buildCheckRequestPayload,
  createErrorCheckState,
  createInitialCheckState,
  createLoadingCheckState,
  createSuccessCheckState,
  deriveCatalogSummary,
  filterEvaluationResults,
  filterPostsByBoard,
  getLangCode,
  getOptionLabel,
  pickBilingualField,
  resolveLocalizedValue,
} from "../src/dashboard/eligibility checker/eligibilityState.js";
import { eligibilitySchema } from "../src/dashboard/eligibility checker/eligibilityValidation.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const enLocale = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../src/i18n/locales/en.json"), "utf8"),
);
const taLocale = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../src/i18n/locales/ta.json"), "utf8"),
);

const FIXTURE_POST_UUID = "11111111-1111-4111-8111-111111111111";
const FIXTURE_TNPSC_POST_UUID = "22222222-2222-4222-8222-222222222222";

const FIXTURE_CATALOG_EMPTY = {
  boards: [
    {
      board: "TNPSC",
      dataAvailability: "AVAILABLE",
      disabled: false,
      statusMessageEn: null,
      statusMessageTa: null,
      postCount: 0,
    },
    {
      board: "MRB",
      dataAvailability: "NOT_AVAILABLE",
      disabled: true,
      statusMessageEn: "Data not yet available",
      statusMessageTa: "தரவு இன்னும் கிடைக்கவில்லை",
      postCount: 0,
    },
  ],
  posts: [],
  options: DEFAULT_ELIGIBILITY_OPTIONS,
};

const FIXTURE_PUBLISHED_POSTS = [
  {
    id: FIXTURE_POST_UUID,
    slug: "fixture-trb-post",
    board: "TRB",
    boardNameEn: "Teachers Recruitment Board (TRB)",
    boardNameTa: "ஆசிரியர் தேர்வு வாரியம் (TRB)",
    titleEn: "Fixture Post Graduate Assistant",
    titleTa: "மாதிரி முதுகலை ஆசிரியர்",
    notificationDate: null,
    ageCalculationDate: null,
    officialSourceUrl: null,
    physicalStandardsEn: null,
    physicalStandardsTa: null,
    otherConditionsEn: null,
    otherConditionsTa: null,
  },
  {
    id: FIXTURE_TNPSC_POST_UUID,
    slug: "fixture-tnpsc-post",
    board: "TNPSC",
    boardNameEn: "TNPSC",
    boardNameTa: "TNPSC",
    titleEn: "Fixture Combined Civil Services",
    titleTa: "மாதிரி ஒருங்கிணைந்த குடிமைப் பணிகள்",
    notificationDate: "2025-07-15",
    ageCalculationDate: "2025-07-01",
    officialSourceUrl: "https://www.tnpsc.gov.in",
    physicalStandardsEn: "Height and chest measurement test required",
    physicalStandardsTa: "உயரம் மற்றும் மார்பளவு தேர்வு தேவை",
    otherConditionsEn: "Tamil Eligibility Test mandatory",
    otherConditionsTa: "தமிழ் தகுதித் தேர்வு கட்டாயம்",
  },
];

test("deriveCatalogSummary handles 0 published posts and keeps MRB disabled", () => {
  const summary = deriveCatalogSummary(FIXTURE_CATALOG_EMPTY);

  assert.equal(summary.hasPublishedPosts, false);
  assert.equal(summary.posts.length, 0);
  const mrb = summary.boards.find((b) => b.board === "MRB");
  assert.ok(mrb);
  assert.equal(mrb.disabled, true);
  assert.equal(mrb.dataAvailability, "NOT_AVAILABLE");

  assert.equal(
    enLocale.dashboard.eligibility.states.verifyingTitle,
    "Exam details are being verified",
  );
  assert.equal(
    taLocale.dashboard.eligibility.states.verifyingTitle,
    "தேர்வு விவரங்கள் சரிபார்க்கப்படுகின்றன",
  );
  assert.equal(
    enLocale.dashboard.eligibility.mrb.unavailableBadge,
    "Data not yet available",
  );
  assert.equal(
    taLocale.dashboard.eligibility.mrb.unavailableBadge,
    "தரவு இன்னும் கிடைக்கவில்லை",
  );
});

test("loading and error check state transitions reset transient errors cleanly", () => {
  const initial = createInitialCheckState();
  assert.equal(initial.status, "empty_initial");
  assert.deepEqual(initial.results, []);

  const errored = createErrorCheckState("Request failed");
  assert.equal(errored.status, "error");
  assert.equal(errored.errorMessage, "Request failed");
  assert.deepEqual(errored.results, []);

  const reloading = createLoadingCheckState(errored);
  assert.equal(reloading.status, "loading");
  assert.equal(reloading.errorMessage, null);
  assert.equal(reloading.activeFilter, "all");
});

test("success check states cover Eligible, Not eligible, and Cannot determine fixtures", () => {
  const eligibleEval = {
    postId: FIXTURE_TNPSC_POST_UUID,
    status: "eligible",
    post: FIXTURE_PUBLISHED_POSTS[1],
    checklist: [{ id: "age", outcome: "pass", textEn: "Within age limit", textTa: "வயது வரம்புக்குள் உள்ளது" }],
  };
  const notEligibleEval = {
    postId: FIXTURE_POST_UUID,
    status: "not_eligible",
    post: FIXTURE_PUBLISHED_POSTS[0],
    checklist: [{ id: "marks", outcome: "fail", textEn: "Below 50%", textTa: "50% க்குக் கீழ்" }],
  };
  const cannotDetermineEval = {
    postId: FIXTURE_POST_UUID,
    status: "cannot_determine",
    post: FIXTURE_PUBLISHED_POSTS[0],
    checklist: [
      {
        id: "age-rule-missing",
        outcome: "indeterminate",
        textEn: "Age limit not specified in source rule",
        textTa: "வயது வரம்பு குறிப்பிடப்படவில்லை",
      },
    ],
  };

  for (const [evalFixture, expectedFilter] of [
    [eligibleEval, "eligible"],
    [notEligibleEval, "not_eligible"],
    [cannotDetermineEval, "cannot_determine"],
  ]) {
    const state = createSuccessCheckState(evalFixture);
    assert.equal(state.status, "results");
    assert.equal(state.results.length, 1);
    assert.equal(filterEvaluationResults(state.results, "all").length, 1);
    assert.equal(filterEvaluationResults(state.results, expectedFilter).length, 1);

    const otherFilter = expectedFilter === "eligible" ? "not_eligible" : "eligible";
    assert.equal(filterEvaluationResults(state.results, otherFilter).length, 0);
  }
});

test("bilingual helpers preserve Tamil/English labels and 'Not specified' fallbacks", () => {
  const enNotSpecified = enLocale.dashboard.eligibility.notSpecified;
  const taNotSpecified = taLocale.dashboard.eligibility.notSpecified;
  assert.equal(enNotSpecified, "Not specified");
  assert.equal(taNotSpecified, "குறிப்பிடப்படவில்லை");

  const missingPost = FIXTURE_PUBLISHED_POSTS[0];
  assert.equal(
    pickBilingualField(missingPost, "physicalStandardsEn", "physicalStandardsTa", "en", enNotSpecified),
    "Not specified",
  );
  assert.equal(
    pickBilingualField(missingPost, "physicalStandardsEn", "physicalStandardsTa", "ta", taNotSpecified),
    "குறிப்பிடப்படவில்லை",
  );
  assert.equal(resolveLocalizedValue(null, "en", enNotSpecified), "Not specified");
  assert.equal(getLangCode("ta-IN"), "ta");
  assert.equal(getLangCode("en-US"), "en");

  const categoryOption = DEFAULT_ELIGIBILITY_OPTIONS.categories[1];
  assert.equal(getOptionLabel(categoryOption, "en"), "Reserved");
  assert.equal(getOptionLabel(categoryOption, "ta"), "இடஒதுக்கீடு");

  assert.equal(filterPostsByBoard(FIXTURE_PUBLISHED_POSTS, "ALL").length, 2);
  assert.equal(filterPostsByBoard(FIXTURE_PUBLISHED_POSTS, "TRB").length, 1);
  assert.equal(filterPostsByBoard(FIXTURE_PUBLISHED_POSTS, "MRB").length, 0);
});

test("eligibilitySchema and buildCheckRequestPayload validate postId, age/dob modes, and options", () => {
  const missingResult = eligibilitySchema.safeParse(EMPTY_ELIGIBILITY_VALUES);
  assert.equal(missingResult.success, false);
  const issuePaths = missingResult.error.issues.map((i) => i.path[0]);
  assert.ok(issuePaths.includes("postId"));
  assert.ok(issuePaths.includes("category"));
  assert.ok(issuePaths.includes("educationLevel"));
  assert.ok(issuePaths.includes("subject"));
  assert.ok(issuePaths.includes("marksPercentage"));

  const missingAgeResult = eligibilitySchema.safeParse({
    ...EMPTY_ELIGIBILITY_VALUES,
    postId: FIXTURE_POST_UUID,
    category: "general",
    educationLevel: "bachelors",
    subject: "mathematics",
    marksPercentage: "68.5",
  });
  assert.equal(missingAgeResult.success, false);
  assert.deepEqual(missingAgeResult.error.issues[0].path, ["age"]);
  assert.equal(
    missingAgeResult.error.issues[0].message,
    "dashboard.eligibility.validation.ageRequired",
  );

  const missingDobResult = eligibilitySchema.safeParse({
    ...EMPTY_ELIGIBILITY_VALUES,
    postId: FIXTURE_POST_UUID,
    ageMode: "dob",
    category: "general",
    educationLevel: "bachelors",
    subject: "mathematics",
    marksPercentage: "68.5",
  });
  assert.equal(missingDobResult.success, false);
  assert.deepEqual(missingDobResult.error.issues[0].path, ["dateOfBirth"]);
  assert.equal(
    missingDobResult.error.issues[0].message,
    "dashboard.eligibility.validation.dobRequired",
  );

  const validAge = eligibilitySchema.safeParse({
    ...EMPTY_ELIGIBILITY_VALUES,
    postId: FIXTURE_POST_UUID,
    ageMode: "age",
    age: "26",
    category: "general",
    educationLevel: "bachelors",
    subject: "mathematics",
    marksPercentage: "68.5",
    certificates: ["bed"],
    tntetPassed: ["paper2"],
  });
  assert.equal(validAge.success, true);
  assert.deepEqual(buildCheckRequestPayload(validAge.data), {
    postId: FIXTURE_POST_UUID,
    category: "general",
    educationLevel: "bachelors",
    subject: "mathematics",
    marksPercentage: 68.5,
    certificates: ["bed"],
    tntetPassed: ["paper2"],
    age: 26,
  });

  const validDob = eligibilitySchema.safeParse({
    ...EMPTY_ELIGIBILITY_VALUES,
    postId: FIXTURE_TNPSC_POST_UUID,
    ageMode: "dob",
    dateOfBirth: "1999-05-10",
    category: "reserved",
    educationLevel: "masters",
    subject: "tamil",
    marksPercentage: "75",
    certificates: [],
    tntetPassed: [],
  });
  assert.equal(validDob.success, true);
  assert.deepEqual(buildCheckRequestPayload(validDob.data), {
    postId: FIXTURE_TNPSC_POST_UUID,
    category: "reserved",
    educationLevel: "masters",
    subject: "tamil",
    marksPercentage: 75,
    certificates: [],
    tntetPassed: [],
    dateOfBirth: "1999-05-10",
  });

  const futureDob = eligibilitySchema.safeParse({
    ...validDob.data,
    dateOfBirth: "2999-01-01",
  });
  assert.equal(futureDob.success, false);
});
