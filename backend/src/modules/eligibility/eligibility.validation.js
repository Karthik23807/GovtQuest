const { z } = require('zod');
const {
  AGE_RULE_STATUSES,
  BOARDS,
  CERTIFICATE_VALUES,
  DATA_AVAILABILITY,
  EDUCATION_LEVEL_VALUES,
  MARKS_RULE_STATUSES,
  PHYSICAL_RULE_STATUSES,
  SUBJECT_VALUES,
  TNTET_PAPER_VALUES,
} = require('./eligibility.constants');
const { isValidOfficialSourceUrl } = require('./eligibility.evaluator');

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidCalendarDate(value) {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year
    || candidate.getUTCMonth() !== month - 1
    || candidate.getUTCDate() !== day
  ) {
    return false;
  }
  return candidate.getTime() <= Date.now();
}

function isValidAnyCalendarDate(value) {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year
    && candidate.getUTCMonth() === month - 1
    && candidate.getUTCDate() === day
  );
}

const optionalTrimmedText = (max = 2000) =>
  z.string().trim().min(1).max(max).nullable().optional();

const requiredTrimmedText = (max = 500) =>
  z.string().trim().min(1).max(max);

const optionalIsoDateSchema = z
  .string()
  .trim()
  .refine(
    (value) => isValidAnyCalendarDate(value) || !Number.isNaN(Date.parse(value)),
    'Enter a valid date (YYYY-MM-DD or ISO-8601).',
  )
  .nullable()
  .optional();

const optionalOfficialUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isValidOfficialSourceUrl, 'Enter a valid http:// or https:// official source URL.')
  .nullable()
  .optional();

const eligibilityCheckBodySchema = z
  .object({
    postId: z.string().uuid('Select a valid exam post.'),
    age: z.number().int().min(15).max(70).optional(),
    dateOfBirth: z
      .string()
      .trim()
      .refine(isValidCalendarDate, 'Enter a valid date of birth in YYYY-MM-DD format.')
      .optional(),
    category: z.enum(['general', 'reserved']),
    educationLevel: z.enum(EDUCATION_LEVEL_VALUES),
    subject: z.enum(SUBJECT_VALUES),
    marksPercentage: z.number().min(0).max(100),
    certificates: z
      .array(z.enum(CERTIFICATE_VALUES))
      .max(CERTIFICATE_VALUES.length)
      .default([]),
    tntetPassed: z
      .array(z.enum(TNTET_PAPER_VALUES))
      .max(TNTET_PAPER_VALUES.length)
      .default([]),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.age === undefined && data.dateOfBirth === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['age'],
        message: 'Provide either age or dateOfBirth.',
      });
    }
  });

const eligibilityCheckSchema = z.object({
  body: eligibilityCheckBodySchema,
  params: z.any().optional(),
  query: z.any().optional(),
});

const postLookupParamsSchema = z.object({
  body: z.any().optional(),
  params: z
    .object({
      postId: z
        .string()
        .trim()
        .min(1)
        .max(120)
        .refine((v) => UUID_RE.test(v) || SLUG_RE.test(v), 'Invalid post identifier.'),
    })
    .strict(),
  query: z.any().optional(),
});

const idParamSchema = z.object({
  body: z.any().optional(),
  params: z.object({ id: z.string().uuid('Invalid record identifier.') }).strict(),
  query: z.any().optional(),
});

const postIdParamSchema = z.object({
  body: z.any().optional(),
  params: z.object({ postId: z.string().uuid('Invalid post identifier.') }).strict(),
  query: z.any().optional(),
});

const adminTreeQuerySchema = z.object({
  body: z.any().optional(),
  params: z.any().optional(),
  query: z
    .object({
      includeArchived: z.enum(['true', 'false']).optional(),
    })
    .strict(),
});

const updateStatusSchema = z.object({
  params: z.object({ id: z.string().uuid('Invalid record identifier.') }).strict(),
  body: z.object({ status: z.enum(['DRAFT', 'PUBLISHED']) }).strict(),
  query: z.any().optional(),
});

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .refine((v) => SLUG_RE.test(v), 'Slug must use lowercase letters, numbers, and hyphens.');

const createExamBodySchema = z
  .object({
    slug: slugSchema,
    board: z.enum(BOARDS),
    boardNameEn: requiredTrimmedText(200),
    boardNameTa: requiredTrimmedText(200),
    nameEn: requiredTrimmedText(250),
    nameTa: requiredTrimmedText(250),
    descriptionEn: optionalTrimmedText(1000),
    descriptionTa: optionalTrimmedText(1000),
    dataAvailability: z
      .enum([DATA_AVAILABILITY.AVAILABLE, DATA_AVAILABILITY.NOT_AVAILABLE])
      .default(DATA_AVAILABILITY.AVAILABLE),
    sortOrder: z.number().int().min(0).max(10000).default(0),
  })
  .strict();

const createExamSchema = z.object({
  body: createExamBodySchema,
  params: z.any().optional(),
  query: z.any().optional(),
});

const updateExamSchema = z.object({
  params: z.object({ id: z.string().uuid() }).strict(),
  body: createExamBodySchema
    .partial()
    .strict()
    .refine((obj) => Object.keys(obj).length > 0, {
      message: 'Provide at least one field to update.',
    }),
  query: z.any().optional(),
});

const notificationFieldsSchema = z.object({
  slug: slugSchema,
  titleEn: requiredTrimmedText(300),
  titleTa: requiredTrimmedText(300),
  notificationNumber: optionalTrimmedText(120),
  notificationDate: optionalIsoDateSchema,
  notificationDateLabel: optionalTrimmedText(150),
  ageCalculationDate: optionalIsoDateSchema,
  officialSourceUrl: optionalOfficialUrlSchema,
  officialSourceLabel: optionalTrimmedText(250),
  sortOrder: z.number().int().min(0).max(10000).default(0),
});

const createNotificationSchema = z.object({
  body: notificationFieldsSchema.extend({ examId: z.string().uuid() }).strict(),
  params: z.any().optional(),
  query: z.any().optional(),
});

const updateNotificationSchema = z.object({
  params: z.object({ id: z.string().uuid() }).strict(),
  body: notificationFieldsSchema
    .extend({ examId: z.string().uuid().optional() })
    .partial()
    .strict()
    .refine((obj) => Object.keys(obj).length > 0, {
      message: 'Provide at least one field to update.',
    }),
  query: z.any().optional(),
});

const categoryAgeEntrySchema = z
  .object({
    min: z.number().int().min(14).max(75).nullable().optional(),
    max: z.number().int().min(14).max(75).nullable().optional(),
    noUpperLimit: z.boolean().optional(),
    postDependentMin: z.number().int().min(14).max(75).nullable().optional(),
    relaxationUnspecified: z.boolean().optional(),
    noteEn: optionalTrimmedText(300),
    noteTa: optionalTrimmedText(300),
  })
  .strict();

const rulePayloadObjectSchema = z
  .object({
    trackNameEn: optionalTrimmedText(150),
    trackNameTa: optionalTrimmedText(150),
    ageCalculationDateOverride: optionalIsoDateSchema,
    ageRuleStatus: z.enum(AGE_RULE_STATUSES),
    ageMin: z.number().int().min(14).max(75).nullable().optional(),
    ageMaxGeneral: z.number().int().min(14).max(75).nullable().optional(),
    hasNoUpperAgeLimit: z.boolean().default(false),
    categoryAgeRules: z
      .object({
        general: categoryAgeEntrySchema.optional(),
        reserved: categoryAgeEntrySchema.optional(),
      })
      .strict()
      .default({}),
    ageLimitEn: optionalTrimmedText(500),
    ageLimitTa: optionalTrimmedText(500),
    categoryRelaxationEn: optionalTrimmedText(500),
    categoryRelaxationTa: optionalTrimmedText(500),
    requiredEducationLevels: z
      .array(z.enum(EDUCATION_LEVEL_VALUES))
      .max(EDUCATION_LEVEL_VALUES.length)
      .default([]),
    higherQualificationRestricted: z.boolean().default(false),
    requiredSubjects: z
      .array(z.enum([...SUBJECT_VALUES, 'post_specific']))
      .max(SUBJECT_VALUES.length + 1)
      .default(['any']),
    minMarksPercentGeneral: z.number().min(0).max(100).nullable().optional(),
    minMarksPercentReserved: z.number().min(0).max(100).nullable().optional(),
    marksRuleStatus: z.enum(MARKS_RULE_STATUSES).default('NOT_SPECIFIED'),
    requiredCertificates: z
      .object({
        allOf: z
          .array(z.enum([...CERTIFICATE_VALUES, 'tntet_paper1', 'tntet_paper2']))
          .default([]),
        anyOfGroups: z
          .array(z.array(z.enum([...CERTIFICATE_VALUES, 'tntet_paper1', 'tntet_paper2'])))
          .default([]),
      })
      .strict()
      .default({ allOf: [], anyOfGroups: [] }),
    higherQualCannotSubstitute: z.boolean().default(false),
    requiresPhysicalTest: z.boolean().default(false),
    physicalRuleStatus: z.enum(PHYSICAL_RULE_STATUSES).default('NONE'),
    otherRuleChecks: z.record(z.string(), z.any()).default({}),
    sortOrder: z.number().int().min(0).max(1000).default(1),
  })
  .strict();

function refineRuleAgeBounds(data, ctx) {
  if (
    data.ageMin !== null
    && data.ageMin !== undefined
    && data.ageMaxGeneral !== null
    && data.ageMaxGeneral !== undefined
    && data.ageMin > data.ageMaxGeneral
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['ageMin'],
      message: 'ageMin cannot exceed ageMaxGeneral.',
    });
  }
}

const rulePayloadBaseSchema = rulePayloadObjectSchema.superRefine(refineRuleAgeBounds);

const postFieldsSchema = z.object({
  slug: slugSchema,
  titleEn: requiredTrimmedText(300),
  titleTa: requiredTrimmedText(300),
  educationalQualEn: optionalTrimmedText(2000),
  educationalQualTa: optionalTrimmedText(2000),
  minQualificationEn: optionalTrimmedText(2000),
  minQualificationTa: optionalTrimmedText(2000),
  eligibleCandidatesEn: optionalTrimmedText(2000),
  eligibleCandidatesTa: optionalTrimmedText(2000),
  physicalStandardsEn: optionalTrimmedText(2000),
  physicalStandardsTa: optionalTrimmedText(2000),
  otherConditionsEn: optionalTrimmedText(2000),
  otherConditionsTa: optionalTrimmedText(2000),
  officialPostUrl: optionalOfficialUrlSchema,
  sortOrder: z.number().int().min(0).max(10000).default(0),
});

const createPostSchema = z.object({
  body: postFieldsSchema
    .extend({
      notificationId: z.string().uuid(),
      rules: z.array(rulePayloadBaseSchema).max(10).optional(),
    })
    .strict(),
  params: z.any().optional(),
  query: z.any().optional(),
});

const updatePostSchema = z.object({
  params: z.object({ id: z.string().uuid() }).strict(),
  body: postFieldsSchema
    .extend({
      notificationId: z.string().uuid().optional(),
      rules: z.array(rulePayloadBaseSchema).max(10).optional(),
    })
    .partial()
    .strict()
    .refine((obj) => Object.keys(obj).length > 0, {
      message: 'Provide at least one field to update.',
    }),
  query: z.any().optional(),
});

const createRuleSchema = z.object({
  params: z.object({ postId: z.string().uuid() }).strict(),
  body: rulePayloadBaseSchema,
  query: z.any().optional(),
});

const updateRuleSchema = z.object({
  params: z.object({ id: z.string().uuid() }).strict(),
  body: rulePayloadObjectSchema
    .partial()
    .strict()
    .superRefine(refineRuleAgeBounds)
    .refine((obj) => Object.keys(obj).length > 0, {
      message: 'Provide at least one field to update.',
    }),
  query: z.any().optional(),
});

module.exports = {
  UUID_RE,
  SLUG_RE,
  adminTreeQuerySchema,
  createExamSchema,
  createNotificationSchema,
  createPostSchema,
  createRuleSchema,
  eligibilityCheckBodySchema,
  eligibilityCheckSchema,
  idParamSchema,
  isValidCalendarDate,
  postIdParamSchema,
  postLookupParamsSchema,
  rulePayloadBaseSchema,
  updateExamSchema,
  updateNotificationSchema,
  updatePostSchema,
  updateRuleSchema,
  updateStatusSchema,
};
