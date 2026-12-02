import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePremium } from "@/lib/premium";
import { rateLimit } from "@/lib/rate-limit";
import { AI_COMMAND_MAX_LENGTH, runAiCommand, type Proposal } from "@/lib/ai/command";
import { prismaCommandStore } from "@/lib/ai/store";
import { getAiQuota } from "@/lib/ai/quota";
import { buildMediaCreateData, resolveMediaUpdate } from "@/lib/media-mutations";

// A command is a few model round trips
export const maxDuration = 60;

const bodySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Command is empty")
    .max(AI_COMMAND_MAX_LENGTH, `Command is too long (max ${AI_COMMAND_MAX_LENGTH} characters)`),
});

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic({ timeout: 45_000, maxRetries: 1 });
  return client;
}

// One change to a single entry that doesn't lower progress is applied right
// away (the UI offers Undo). Anything else waits for the user to confirm.
function canAutoApply(proposals: Proposal[]) {
  if (proposals.length !== 1) return false;
  const [proposal] = proposals;
  return proposal.kind === "create" || proposal.after.progress >= proposal.before.progress;
}

async function applyProposal(userId: string, proposal: Proposal) {
  if (proposal.kind === "create") {
    const created = await prisma.mediaItem.create({
      data: buildMediaCreateData(userId, proposal.data),
    });
    return { id: created.id };
  }

  const existing = await prisma.mediaItem.findFirst({
    where: { id: proposal.id, userId },
  });
  if (!existing) return null;
  await prisma.mediaItem.update({
    where: { id: existing.id },
    data: resolveMediaUpdate(existing, proposal.changes),
  });
  return { id: existing.id };
}

export async function GET() {
  const { user, error } = await requirePremium();
  if (error) return error;
  return NextResponse.json(await getAiQuota(user.id));
}

export async function POST(request: Request) {
  const { user, error } = await requirePremium();
  if (error) return error;

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set: AI commands are disabled");
    return NextResponse.json(
      { error: "AI commands are not available right now." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const limited = await rateLimit("aiCommand", user.id);
  if (limited) return limited;

  const quota = await getAiQuota(user.id);
  if (quota.remaining <= 0) {
    return NextResponse.json(
      { error: "Daily AI command limit reached. Try again tomorrow.", code: "AI_QUOTA", ...quota },
      { status: 429 }
    );
  }

  let action = "command:error";
  try {
    const result = await runAiCommand({
      client: getClient(),
      store: prismaCommandStore(user.id),
      text: parsed.data.text,
    });
    console.info("AI command usage:", JSON.stringify(result.usage));

    if (result.outcome !== "ok") {
      action = `command:${result.outcome}`;
      return NextResponse.json({
        outcome: result.outcome,
        reply: "",
        proposals: [],
        applied: null,
        remaining: quota.remaining - 1,
      });
    }

    let applied: { id: string } | null = null;
    if (canAutoApply(result.proposals)) {
      applied = await applyProposal(user.id, result.proposals[0]);
    }
    action =
      result.proposals.length === 0
        ? "command:reply"
        : applied
          ? "command:applied"
          : "command:preview";

    return NextResponse.json({
      outcome: "ok",
      reply: result.reply,
      proposals: result.proposals,
      applied,
      remaining: quota.remaining - 1,
    });
  } catch (err) {
    console.error("AI command error:", err);
    const status = err instanceof Anthropic.RateLimitError ? 503 : 502;
    return NextResponse.json(
      { error: "The AI assistant is unavailable. Please try again." },
      { status }
    );
  } finally {
    // Every attempt counts toward the quota and the audit log
    await prisma.aiUsageLog
      .create({
        data: { userId: user.id, action, succeeded: !action.endsWith(":error") },
      })
      .catch((logError) => console.error("AI usage log error:", logError));
  }
}
