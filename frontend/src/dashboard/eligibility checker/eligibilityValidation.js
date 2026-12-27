import { z } from "zod";

export const eligibilitySchema = z.object({
  age: z
    .string()
    .trim()
    .min(1, "dashboard.eligibility.validation.ageRequired")
    .refine((value) => /^\d+$/.test(value), "dashboard.eligibility.validation.ageInvalid")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isInteger(parsed) && parsed >= 15 && parsed <= 70;
    }, "dashboard.eligibility.validation.ageRange"),
  highestQualification: z
    .string()
    .trim()
    .min(1, "dashboard.eligibility.validation.qualificationRequired")
    .min(2, "dashboard.eligibility.validation.qualificationLength")
    .max(120, "dashboard.eligibility.validation.qualificationLength"),
  subject: z
    .string()
    .trim()
    .min(1, "dashboard.eligibility.validation.subjectRequired")
    .min(2, "dashboard.eligibility.validation.subjectLength")
    .max(100, "dashboard.eligibility.validation.subjectLength"),
  marksPercentage: z
    .string()
    .trim()
    .min(1, "dashboard.eligibility.validation.marksRequired")
    .refine((value) => /^\d+(?:\.\d{1,2})?$/.test(value), "dashboard.eligibility.validation.marksInvalid")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100;
    }, "dashboard.eligibility.validation.marksRange"),
  category: z.enum(["general", "reserved"], {
    message: "dashboard.eligibility.validation.categoryRequired",
  }),
  additionalQualifications: z.array(z.string()).default([]),
  tntetPassed: z.array(z.string()).default([]),
});
