import { z } from "zod";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const contactSchema = z.object({
  name: z.string().min(2, "Name is required."),
  email: z.string().regex(EMAIL_RE, "Enter a valid email."),
  subject: z.string().min(2, "Subject is required."),
  message: z.string().min(10, "Message must be at least 10 characters."),
});

export const loginSchema = z.object({
  email: z.string().regex(EMAIL_RE, "Enter a valid email."),
});

export const signupSchema = z.object({
  name: z.string().min(2, "Name is required."),
  email: z.string().regex(EMAIL_RE, "Enter a valid email."),
});