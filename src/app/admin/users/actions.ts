"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { PLAN_CHOICES, type PlanChoice } from "@/lib/plan";

const DAY_MS = 24 * 60 * 60 * 1000;

const setUserPlanSchema = z.object({
  userId: z.uuid(),
  choice: z.enum(PLAN_CHOICES),
});

export async function setUserPlan(
  userId: string,
  choice: PlanChoice
): Promise<{ ok: true } | { ok: false; error: string }> {
  // Server actions are reachable by POST from anywhere; check the role here,
  // not only in the page that renders the form
  await requireAdmin();

  const parsed = setUserPlanSchema.safeParse({ userId, choice });
  if (!parsed.success) {
    return { ok: false, error: "Invalid request" };
  }

  const now = Date.now();
  const data =
    parsed.data.choice === "FREE"
      ? { plan: "FREE" as const, planExpiresAt: null }
      : {
          plan: "PREMIUM" as const,
          planExpiresAt:
            parsed.data.choice === "PREMIUM_30D"
              ? new Date(now + 30 * DAY_MS)
              : parsed.data.choice === "PREMIUM_1Y"
                ? new Date(now + 365 * DAY_MS)
                : null,
        };

  try {
    await prisma.user.update({ where: { id: parsed.data.userId }, data });
  } catch (error) {
    console.error("Set user plan error:", error);
    return { ok: false, error: "Failed to update plan" };
  }

  revalidatePath("/admin/users");
  return { ok: true };
}
