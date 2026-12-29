import { z } from "zod";
import { DEFAULT_ELIGIBILITY_OPTIONS } from "./eligibilityState.js";

const EDUCATION_VALUES = DEFAULT_ELIGIBILITY_OPTIONS.educationLevels.map((item) => item.value);
const SUBJECT_VALUES = DEFAULT_ELIGIBILITY_OPTIONS.subjects.map((item) => item.value);
const CERTIFICATE_VALUES = DEFAULT_ELIGIBILITY_OPTIONS.certificates.map((item) => item.value);
const TNTET_VALUES = DEFAULT_ELIGIBILITY_OPTIONS.tntetPapers.map((item) => item.value);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidPastCalendarDate(value) {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    return false;
  }
  return date.getTime() <= Date.now();
}

export const eligibilitySchema = z
  .object({
    board: z.string().default("ALL"),
    postId: z
      .string()
      .trim()
      .min(1, "dashboard.eligibility.validation.postRequired")
      .uuid("dashboard.eligibility.validation.postRequired"),
    ageMode: z.enum(["age", "dob"]).default("age"),
    age: z.string().trim().default(""),
    dateOfBirth: z.string().trim().default(""),
    category: z.enum(["general", "reserved"], {
      message: "dashboard.eligibility.validation.categoryRequired",
    }),
    educationLevel: z
      .string()
      .trim()
      .min(1, "dashboard.eligibility.validation.qualificationRequired")
      .refine(
        (value) => EDUCATION_VALUES.includes(value),
        "dashboard.eligibility.validation.qualificationRequired",
      ),
    subject: z
      .string()
      .trim()
      .min(1, "dashboard.eligibility.validation.subjectRequired")
      .refine(
        (value) => SUBJECT_VALUES.includes(value),
        "dashboard.eligibility.validation.subjectRequired",
      ),
    marksPercentage: z
      .string()
      .trim()
      .min(1, "dashboard.eligibility.validation.marksRequired")
      .refine(
        (value) => /^\d+(?:\.\d{1,2})?$/.test(value),
        "dashboard.eligibility.validation.marksInvalid",
      )
      .refine((value) => {
        const parsed = Number(value);
        return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100;
      }, "dashboard.eligibility.validation.marksRange"),
    certificates: z.array(z.enum(CERTIFICATE_VALUES)).default([]),
    tntetPassed: z.array(z.enum(TNTET_VALUES)).default([]),
  })
  .superRefine((values, ctx) => {
    if (values.ageMode === "dob") {
      if (!values.dateOfBirth) {
        ctx.addIssue({
          code: "custom",
          path: ["dateOfBirth"],
          message: "dashboard.eligibility.validation.dobRequired",
        });
      } else if (!isValidPastCalendarDate(values.dateOfBirth)) {
        ctx.addIssue({
          code: "custom",
          path: ["dateOfBirth"],
          message: "dashboard.eligibility.validation.dobInvalid",
        });
      }
      return;
    }

    if (!values.age) {
      ctx.addIssue({
        code: "custom",
        path: ["age"],
        message: "dashboard.eligibility.validation.ageRequired",
      });
      return;
    }
    if (!/^\d+$/.test(values.age)) {
      ctx.addIssue({
        code: "custom",
        path: ["age"],
        message: "dashboard.eligibility.validation.ageInvalid",
      });
      return;
    }
    const parsedAge = Number(values.age);
    if (!Number.isInteger(parsedAge) || parsedAge < 15 || parsedAge > 70) {
      ctx.addIssue({
        code: "custom",
        path: ["age"],
        message: "dashboard.eligibility.validation.ageRange",
      });
    }
  });
