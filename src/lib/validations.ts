import { z } from "zod";

// Usernames and emails are stored lowercase so "John" and "john" are the
// same account. Always parse them through these schemas before a lookup.
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(20, "Username must be at most 20 characters")
  .regex(
    /^[a-zA-Z0-9_]+$/,
    "Username can only contain letters, numbers, and underscores"
  )
  .transform((v) => v.toLowerCase());

export const emailSchema = z
  .string()
  .trim()
  .email("Invalid email address")
  .transform((v) => v.toLowerCase());

// Auth validations
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Username or email must be at least 3 characters")
    .transform((v) => v.toLowerCase()),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must be at most 100 characters"),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must be at most 100 characters"),
});

export const completeProfileSchema = z.object({
  username: usernameSchema,
});

// Media validations
export const createMediaSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title is too long"),
  type: z.enum(["ANIME", "DONGHUA", "MOVIE", "MANGA", "MANHWA", "MANHUA", "OTHER"]),
  category: z.enum(["WATCH", "READ"]),
  imageUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  totalUnits: z.number().int().positive().optional().nullable(),
  status: z.enum(["IN_PROGRESS", "COMPLETED", "ON_HOLD", "DROPPED", "PLANNED"]),
  progress: z.number().int().min(0).default(0),
  rating: z.number().int().min(1).max(10).optional().nullable(),
  notes: z.string().max(1000, "Notes are too long").optional(),
});

// Override progress without .default(0): in Zod 4, .partial() still applies
// defaults, which would reset progress to 0 on every update that omits it
export const updateMediaSchema = createMediaSchema
  .extend({ progress: z.number().int().min(0) })
  .partial();

export const updateProgressSchema = z.object({
  progress: z.number().int().min(0),
});

// Types
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type CompleteProfileInput = z.infer<typeof completeProfileSchema>;
export type CreateMediaInput = z.infer<typeof createMediaSchema>;
export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;
export type UpdateProgressInput = z.infer<typeof updateProgressSchema>;
