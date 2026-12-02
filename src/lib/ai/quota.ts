import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

// Limits for AI commands, counted from AiUsageLog.
//
// Worst case per command, with the bounds in src/lib/ai/command.ts
// (claude-haiku-5-5, at most 4 requests of ~5K input and 1K output tokens):
// 20K x $0.10/M + 4K x $0.50/M = ~$0.004. A user who uses the whole monthly
// limit costs at most ~$0.20, well under the plan price (Rp11.111, ~$0.68).
// Measured with scripts/eval-ai-commands.ts on 2026-12-02: ~$0.0004 per
// command on average.
export const AI_DAILY_LIMIT = 5;
export const AI_MONTHLY_LIMIT = 50; // rolling 30 days
// Across all users, a safety net against bugs or a leaked account
const AI_GLOBAL_DAILY_LIMIT = Number(process.env.AI_GLOBAL_DAILY_LIMIT) || 300;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface AiQuota {
  dailyLimit: number;
  monthlyLimit: number;
  usedToday: number;
  usedMonth: number;
  remaining: number;
}

async function countUsage(
  db: Prisma.TransactionClient,
  userId: string,
  now: Date
): Promise<AiQuota> {
  // Failed attempts (our or the API's outage) don't use up the quota
  const base = { userId, succeeded: true };
  const [usedToday, usedMonth] = await Promise.all([
    db.aiUsageLog.count({ where: { ...base, createdAt: { gt: new Date(now.getTime() - DAY_MS) } } }),
    db.aiUsageLog.count({ where: { ...base, createdAt: { gt: new Date(now.getTime() - 30 * DAY_MS) } } }),
  ]);
  return {
    dailyLimit: AI_DAILY_LIMIT,
    monthlyLimit: AI_MONTHLY_LIMIT,
    usedToday,
    usedMonth,
    remaining: Math.max(0, Math.min(AI_DAILY_LIMIT - usedToday, AI_MONTHLY_LIMIT - usedMonth)),
  };
}

export function getAiQuota(userId: string, now: Date = new Date()) {
  return countUsage(prisma, userId, now);
}

export type Reservation =
  | { ok: true; logId: string; quota: AiQuota }
  | { ok: false; reason: "user" | "global"; quota: AiQuota };

// Checks the limits and records the attempt in one transaction. A per-user
// advisory lock makes parallel requests wait, so they can't all pass the
// check before any of them is counted.
export async function reserveAiCommand(userId: string, now: Date = new Date()): Promise<Reservation> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`ai-command:${userId}`}))`;
    const quota = await countUsage(tx, userId, now);
    if (quota.remaining <= 0) return { ok: false, reason: "user", quota };

    const globalToday = await tx.aiUsageLog.count({
      where: { createdAt: { gt: new Date(now.getTime() - DAY_MS) } },
    });
    if (globalToday >= AI_GLOBAL_DAILY_LIMIT) return { ok: false, reason: "global", quota };

    const log = await tx.aiUsageLog.create({
      data: { userId, action: "command:pending", succeeded: true },
    });
    return {
      ok: true,
      logId: log.id,
      quota: { ...quota, usedToday: quota.usedToday + 1, usedMonth: quota.usedMonth + 1, remaining: quota.remaining - 1 },
    };
  });
}

export async function finishAiCommand(logId: string, action: string, succeeded: boolean) {
  await prisma.aiUsageLog
    .update({ where: { id: logId }, data: { action, succeeded } })
    .catch((error) => console.error("AI usage log error:", error));
}
