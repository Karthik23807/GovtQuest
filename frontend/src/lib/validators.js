import { z } from "zod";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const contactSchema = z.object({
  name: z.string().min(2, "Name is required."),
  email: z.string().regex(EMAIL_RE, "Enter a valid email."),
  subject: z.string().min(2, "Subject is required."),
  message: z.string().min(10, "Message must be at least 10 characters."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().regex(EMAIL_RE, "Enter a valid email."),
  password: z.string().min(1, "Password is required."),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(100, "Name must be 100 characters or fewer."),
  email: z.string().trim().toLowerCase().regex(EMAIL_RE, "Enter a valid email."),
  password: z.string()
    .min(8, "Password must be at least 8 characters.")
    .refine((password) => new TextEncoder().encode(password).length <= 72, "Password must be 72 bytes or fewer."),
});
