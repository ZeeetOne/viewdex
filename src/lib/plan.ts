import type { SubscriptionPlan } from "@prisma/client";

export interface PlanFields {
  plan: SubscriptionPlan;
  planExpiresAt: Date | null;
}

// PREMIUM counts only until planExpiresAt; null means it doesn't expire.
// A lapsed plan stays PREMIUM in the database until it is renewed or
// revoked, so always check through this function.
export function isPremium(user: PlanFields, now: Date = new Date()): boolean {
  return (
    user.plan === "PREMIUM" &&
    (user.planExpiresAt === null || user.planExpiresAt > now)
  );
}

// Plan changes an admin can make by hand (before payments exist)
export const PLAN_CHOICES = [
  "FREE",
  "PREMIUM_30D",
  "PREMIUM_1Y",
  "PREMIUM_LIFETIME",
] as const;
export type PlanChoice = (typeof PLAN_CHOICES)[number];
