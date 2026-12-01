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
const MEDIA_TYPES = ["ANIME", "DONGHUA", "MOVIE", "MANGA", "MANHWA", "MANHUA", "OTHER"] as const;
const MEDIA_CATEGORIES = ["WATCH", "READ"] as const;
const TRACK_STATUSES = ["IN_PROGRESS", "COMPLETED", "ON_HOLD", "DROPPED", "PLANNED"] as const;

// Rendered as a link, so only web addresses: no javascript: or data: URLs
const webUrlSchema = z
  .string()
  .trim()
  .max(500, "Website URL is too long")
  .url("Invalid URL")
  .refine((v) => /^https?:\/\//i.test(v), "Website URL must start with http:// or https://");

export const createMediaSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title is too long"),
  altTitles: z.string().max(500, "Alternative titles are too long").optional(),
  description: z.string().max(2000, "Description is too long").optional(),
  websiteUrl: webUrlSchema.optional().or(z.literal("")),
  type: z.enum(MEDIA_TYPES),
  category: z.enum(MEDIA_CATEGORIES),
  imageUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  totalUnits: z.number().int().positive().optional().nullable(),
  status: z.enum(TRACK_STATUSES),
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

// Query params for GET /api/media. Empty strings count as "not set".
const optionalParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), schema.optional());

export const MEDIA_PAGE_SIZE = 30;

export const mediaQuerySchema = z.object({
  type: optionalParam(z.enum(MEDIA_TYPES, "Invalid type")),
  // Comma-separated, e.g. ?types=ANIME,DONGHUA,MOVIE
  types: optionalParam(
    z
      .string()
      .transform((v) => v.split(",").filter(Boolean))
      .pipe(z.array(z.enum(MEDIA_TYPES, "Invalid types")).max(MEDIA_TYPES.length))
  ),
  category: optionalParam(z.enum(MEDIA_CATEGORIES, "Invalid category")),
  status: optionalParam(z.enum(TRACK_STATUSES, "Invalid status")),
  search: optionalParam(z.string().trim().max(200, "Search is too long")),
  sortBy: optionalParam(
    z.enum(
      ["updatedAt", "createdAt", "title", "rating", "progress", "status"],
      "Invalid sortBy"
    )
  ).transform((v) => v ?? "updatedAt"),
  sortOrder: optionalParam(z.enum(["asc", "desc"], "Invalid sortOrder")).transform(
    (v) => v ?? "desc"
  ),
  limit: optionalParam(
    z.coerce.number("Invalid limit").int("Invalid limit").min(1, "Invalid limit").max(100, "Invalid limit")
  ).transform((v) => v ?? MEDIA_PAGE_SIZE),
  offset: optionalParam(
    z.coerce.number("Invalid offset").int("Invalid offset").min(0, "Invalid offset")
  ).transform((v) => v ?? 0),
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
export type MediaQuery = z.infer<typeof mediaQuerySchema>;
