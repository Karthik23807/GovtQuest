import { z } from "zod";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const STRICT_EMAIL_RE = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

export const PASSWORD_POLICY = Object.freeze({
  MIN_LENGTH: 8,
  MAX_UTF8_BYTES: 72,
});

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

export function isValidLegacyEmail(value = "") {
  if (typeof value !== "string" || CONTROL_CHAR_RE.test(value)) return false;
  const email = value.trim().toLowerCase();
  return Boolean(email && email.length <= 254 && EMAIL_RE.test(email));
}

export function isValidStrictEmail(value = "") {
  if (typeof value !== "string" || CONTROL_CHAR_RE.test(value)) return false;
  const email = value.trim().toLowerCase();
  if (!email || email.length > 254 || !STRICT_EMAIL_RE.test(email)) return false;
  const atIndex = email.indexOf("@");
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  if (!local || local.length > 64 || !domain) return false;
  const labels = domain.split(".");
  if (labels.length < 2) return false;
  for (const label of labels) {
    if (!label || label.length > 63 || label.startsWith("-") || label.endsWith("-")) {
      return false;
    }
  }
  const tld = labels[labels.length - 1];
  return tld.length >= 2 && !/^\d+$/.test(tld);
}

const legacyEmailSchema = z.string()
  .refine((value) => isValidLegacyEmail(value), "validation.EMAIL_INVALID")
  .transform((value) => value.trim().toLowerCase());

const strictEmailSchema = z.string()
  .refine((value) => isValidStrictEmail(value), "validation.EMAIL_INVALID")
  .transform((value) => value.trim().toLowerCase());

export function getUtf8ByteLength(value = "") {
  return new TextEncoder().encode(value).length;
}

const passwordRequirements = [
  (password) => password.length >= PASSWORD_POLICY.MIN_LENGTH,
  (password) => /[A-Z]/.test(password),
  (password) => /[a-z]/.test(password),
  (password) => /\d/.test(password),
  (password) => /[^\p{L}\p{N}\s]/u.test(password),
];

export function getPasswordRequirements(password = "") {
  return passwordRequirements.map((check) => check(password));
}

export const newPasswordSchema = z.string().superRefine((password, ctx) => {
  if (CONTROL_CHAR_RE.test(password)) {
    ctx.addIssue({
      code: "custom",
      message: "validation.PASSWORD_INVALID_CHARS",
    });
  }

  if (password.length < PASSWORD_POLICY.MIN_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: "validation.PASSWORD_MIN_LENGTH",
    });
    return;
  }

  if (getUtf8ByteLength(password) > PASSWORD_POLICY.MAX_UTF8_BYTES) {
    ctx.addIssue({
      code: "custom",
      message: "validation.PASSWORD_MAX_BYTES",
    });
    return;
  }

  if (!/[A-Z]/.test(password)) {
    ctx.addIssue({
      code: "custom",
      message: "validation.PASSWORD_UPPERCASE_REQUIRED",
    });
  }
  if (!/[a-z]/.test(password)) {
    ctx.addIssue({
      code: "custom",
      message: "validation.PASSWORD_LOWERCASE_REQUIRED",
    });
  }
  if (!/\d/.test(password)) {
    ctx.addIssue({
      code: "custom",
      message: "validation.PASSWORD_DIGIT_REQUIRED",
    });
  }
  if (!/[^\p{L}\p{N}\s]/u.test(password)) {
    ctx.addIssue({
      code: "custom",
      message: "validation.PASSWORD_SPECIAL_REQUIRED",
    });
  }
});

export const contactSchema = z.object({
  name: z.string()
    .refine((value) => !CONTROL_CHAR_RE.test(value), "validation.INVALID_INPUT")
    .transform((value) => value.trim())
    .pipe(z.string().min(2, "validation.CONTACT_NAME_LENGTH").max(100, "validation.CONTACT_NAME_LENGTH")),
  email: strictEmailSchema,
  subject: z.string()
    .refine((value) => !CONTROL_CHAR_RE.test(value), "validation.INVALID_INPUT")
    .transform((value) => value.trim())
    .pipe(z.string().min(2, "validation.CONTACT_SUBJECT_LENGTH").max(150, "validation.CONTACT_SUBJECT_LENGTH")),
  message: z.string().trim().min(10, "validation.CONTACT_MESSAGE_MIN").max(2000, "validation.CONTACT_MESSAGE_MAX"),
  website: z.string().optional(),
});

export const loginSchema = z.object({
  email: legacyEmailSchema,
  password: z.string().min(1, "validation.PASSWORD_REQUIRED"),
});

export const forgotPasswordSchema = z.object({
  email: legacyEmailSchema,
});

export const resetPasswordSchema = z.object({
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, "validation.CONFIRM_PASSWORD_REQUIRED"),
}).refine((values) => values.password === values.confirmPassword, {
  message: "validation.PASSWORDS_DO_NOT_MATCH",
  path: ["confirmPassword"],
});

export const signupSchema = z.object({
  name: z.string()
    .refine((value) => !CONTROL_CHAR_RE.test(value), "validation.INVALID_INPUT")
    .transform((value) => value.trim())
    .pipe(z.string().min(2, "validation.NAME_LENGTH").max(100, "validation.NAME_LENGTH")),
  email: strictEmailSchema,
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, "validation.CONFIRM_PASSWORD_REQUIRED"),
}).refine((values) => values.password === values.confirmPassword, {
  message: "validation.PASSWORDS_DO_NOT_MATCH",
  path: ["confirmPassword"],
}).transform(({ name, email, password }) => ({ name, email, password }));
