"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Crown, Loader2, Lock, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Proposal, TrackedFields } from "@/lib/ai/command";
import { getProgressLabel, getStatusLabel } from "@/lib/media-utils";

const MAX_LENGTH = 300;

interface Quota {
  dailyLimit: number;
  monthlyLimit: number;
  usedToday: number;
  usedMonth: number;
  remaining: number;
}

interface CommandResponse {
  outcome: "ok" | "refused" | "incomplete";
  reply: string;
  proposals: Proposal[];
  applied: { id: string } | null;
  quota: Quota;
}

class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || "Something went wrong", response.status);
  }
  return data as T;
}

function describe(proposal: Proposal): string {
  if (proposal.kind === "create") {
    const { data } = proposal;
    return `Add "${data.title}" (${getStatusLabel(data.status, data.category)})`;
  }
  const { before, after, type, category } = proposal;
  const unit = getProgressLabel(type).toLowerCase();
  const parts: string[] = [];
  if (after.progress !== before.progress) {
    parts.push(`${unit} ${before.progress} → ${after.progress}`);
  }
  if (after.status !== before.status) {
    parts.push(getStatusLabel(after.status, category));
  }
  if (after.rating !== before.rating) {
    parts.push(`rating ${before.rating ?? "-"} → ${after.rating ?? "-"}`);
  }
  if (after.totalUnits !== before.totalUnits) {
    parts.push(`total ${before.totalUnits ?? "?"} → ${after.totalUnits ?? "?"}`);
  }
  return `${proposal.title}: ${parts.join(", ") || "no change"}`;
}

// Sends the change through the regular media API, so the same validation
// and ownership checks apply as for a manual edit
async function applyThroughApi(proposal: Proposal) {
  if (proposal.kind === "create") {
    return readJson(
      await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proposal.data),
      })
    );
  }
  return readJson(
    await fetch(`/api/media/${proposal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(proposal.changes),
    })
  );
}

async function undo(proposal: Proposal, appliedId: string) {
  if (proposal.kind === "create") {
    await readJson(await fetch(`/api/media/${appliedId}`, { method: "DELETE" }));
    return;
  }
  const before: TrackedFields = proposal.before;
  await readJson(
    await fetch(`/api/media/${appliedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(before),
    })
  );
}

export function AiCommand() {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [pending, setPending] = useState<Proposal[]>([]);

  const quota = useQuery({
    queryKey: ["ai-quota"],
    queryFn: async () => readJson<Quota>(await fetch("/api/ai/command")),
    retry: false,
    staleTime: 60_000,
  });
  const locked = quota.error instanceof ApiError && quota.error.status === 403;

  const refreshMedia = () => queryClient.invalidateQueries({ queryKey: ["media"] });

  const command = useMutation({
    mutationFn: async (input: string) =>
      readJson<CommandResponse>(
        await fetch("/api/ai/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: input }),
        })
      ),
    onSuccess: (data) => {
      queryClient.setQueryData<Quota>(["ai-quota"], data.quota);

      if (data.outcome !== "ok") {
        setReply(
          data.outcome === "refused"
            ? "Sorry, I can't help with that command."
            : "That command was too complex. Try a shorter or more specific one."
        );
        setPending([]);
        return;
      }

      setReply(data.reply || null);
      setText("");

      if (data.applied) {
        const proposal = data.proposals[0];
        const appliedId = data.applied.id;
        refreshMedia();
        toast.success(describe(proposal), {
          action: {
            label: "Undo",
            onClick: () => {
              undo(proposal, appliedId)
                .then(() => {
                  refreshMedia();
                  toast.success("Change undone");
                })
                .catch((error: Error) => toast.error(error.message));
            },
          },
        });
        setPending([]);
      } else {
        setPending(data.proposals);
      }
    },
    onError: (error: Error) => {
      if (error instanceof ApiError && error.status === 429) {
        queryClient.invalidateQueries({ queryKey: ["ai-quota"] });
      }
      toast.error(error.message);
    },
  });

  const apply = useMutation({
    mutationFn: async (proposals: Proposal[]) => {
      let failed = 0;
      for (const proposal of proposals) {
        try {
          await applyThroughApi(proposal);
        } catch {
          failed++;
        }
      }
      return { applied: proposals.length - failed, failed };
    },
    onSuccess: ({ applied, failed }) => {
      refreshMedia();
      setPending([]);
      setReply(null);
      if (failed > 0) {
        toast.error(`${applied} change(s) applied, ${failed} failed`);
      } else {
        toast.success(`${applied} change(s) applied`);
      }
    },
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = text.trim();
    if (!input || command.isPending || locked) return;
    setReply(null);
    setPending([]);
    command.mutate(input);
  };

  const remaining = quota.data?.remaining;
  const outOfQuota = remaining !== undefined && remaining <= 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-primary" />
          AI Command
        </CardTitle>
        {locked ? (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Crown className="h-3 w-3" /> Premium
          </span>
        ) : (
          quota.data && (
            <span className="text-xs text-muted-foreground">
              {quota.data.remaining} left
              <span className="hidden sm:inline">
                {" "}
                · {quota.data.usedToday}/{quota.data.dailyLimit} today, {quota.data.usedMonth}/
                {quota.data.monthlyLimit} this month
              </span>
            </span>
          )
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder='e.g. "update manhwa Solo Leveling ke chapter 32"'
            maxLength={MAX_LENGTH}
            disabled={locked || command.isPending || apply.isPending}
            aria-label="AI command"
          />
          <Button
            type="submit"
            disabled={locked || outOfQuota || !text.trim() || command.isPending || apply.isPending}
          >
            {command.isPending ? <Loader2 className="animate-spin" /> : locked ? <Lock /> : <Sparkles />}
            Run
          </Button>
        </form>

        {locked && (
          <p className="text-sm text-muted-foreground">
            Update your list by typing what changed.{" "}
            <Link href="/dashboard/settings" className="text-primary underline-offset-4 hover:underline">
              Upgrade to Premium
            </Link>{" "}
            to use AI commands.
          </p>
        )}
        {outOfQuota && !locked && (
          <p className="text-sm text-muted-foreground">
            You&apos;ve used your AI commands for now ({quota.data?.dailyLimit} a day,{" "}
            {quota.data?.monthlyLimit} per 30 days).
          </p>
        )}

        {reply && <p className="text-sm">{reply}</p>}

        {pending.length > 0 && (
          <div className="space-y-2 rounded-md border p-3">
            <p className="text-sm font-medium">Review these changes:</p>
            <ul className="max-h-60 space-y-1 overflow-y-auto text-sm text-muted-foreground">
              {pending.map((proposal, index) => (
                <li key={proposal.kind === "update" ? proposal.id : `create-${index}`}>
                  {describe(proposal)}
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => apply.mutate(pending)} disabled={apply.isPending}>
                {apply.isPending && <Loader2 className="animate-spin" />}
                Apply
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setPending([]);
                  setReply(null);
                }}
                disabled={apply.isPending}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
