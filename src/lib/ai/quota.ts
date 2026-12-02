import { prisma } from "@/lib/db";

// Commands per user in a rolling 24 hours, counted from AiUsageLog. Each
// command is a few paid model requests (cost estimate in #31), so this
// bounds what one user can spend; the rate limit stops bursts.
export const AI_DAILY_LIMIT = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function getAiQuota(userId: string, now: Date = new Date()) {
  const used = await prisma.aiUsageLog.count({
    // Failed attempts (our or the API's outage) don't use up the quota
    where: {
      userId,
      succeeded: true,
      createdAt: { gt: new Date(now.getTime() - DAY_MS) },
    },
  });
  return {
    limit: AI_DAILY_LIMIT,
    used,
    remaining: Math.max(0, AI_DAILY_LIMIT - used),
  };
}
