import { z } from "zod";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_POLICY = Object.freeze({
  MIN_LENGTH: 8,
  MAX_UTF8_BYTES: 72,
});

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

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
  name: z.string().trim().min(2, "validation.CONTACT_NAME_LENGTH").max(100, "validation.CONTACT_NAME_LENGTH"),
  email: z.string().trim().toLowerCase().max(254, "validation.EMAIL_INVALID").regex(EMAIL_RE, "validation.EMAIL_INVALID"),
  subject: z.string().trim().min(2, "validation.CONTACT_SUBJECT_LENGTH").max(150, "validation.CONTACT_SUBJECT_LENGTH"),
  message: z.string().trim().min(10, "validation.CONTACT_MESSAGE_MIN").max(2000, "validation.CONTACT_MESSAGE_MAX"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254, "validation.EMAIL_INVALID").regex(EMAIL_RE, "validation.EMAIL_INVALID"),
  password: z.string().min(1, "validation.PASSWORD_REQUIRED"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().max(254, "validation.EMAIL_INVALID").regex(EMAIL_RE, "validation.EMAIL_INVALID"),
});

export const resetPasswordSchema = z.object({
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, "validation.CONFIRM_PASSWORD_REQUIRED"),
}).refine((values) => values.password === values.confirmPassword, {
  message: "validation.PASSWORDS_DO_NOT_MATCH",
  path: ["confirmPassword"],
});

export const signupSchema = z.object({
  name: z.string().trim().min(2, "validation.NAME_LENGTH").max(100, "validation.NAME_LENGTH"),
  email: z.string().trim().toLowerCase().max(254, "validation.EMAIL_INVALID").regex(EMAIL_RE, "validation.EMAIL_INVALID"),
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, "validation.CONFIRM_PASSWORD_REQUIRED"),
}).refine((values) => values.password === values.confirmPassword, {
  message: "validation.PASSWORDS_DO_NOT_MATCH",
  path: ["confirmPassword"],
}).transform(({ name, email, password }) => ({ name, email, password }));
