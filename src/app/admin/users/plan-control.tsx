"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PlanChoice } from "@/lib/plan";
import { setUserPlan } from "./actions";

const CHOICE_LABELS: Record<PlanChoice, string> = {
  FREE: "Free",
  PREMIUM_30D: "Premium · 30 days",
  PREMIUM_1Y: "Premium · 1 year",
  PREMIUM_LIFETIME: "Premium · no expiry",
};

export function PlanControl({
  userId,
  username,
}: {
  userId: string;
  username: string;
}) {
  const [choice, setChoice] = useState<PlanChoice | "">("");
  const [isPending, startTransition] = useTransition();

  const apply = () => {
    if (!choice) return;
    startTransition(async () => {
      const result = await setUserPlan(userId, choice);
      if (result.ok) {
        toast.success(`@${username}: ${CHOICE_LABELS[choice]}`);
        setChoice("");
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <div className="flex items-center gap-2">
      <Select value={choice} onValueChange={(v) => setChoice(v as PlanChoice)}>
        <SelectTrigger className="h-8 w-[170px]" aria-label={`Set plan for @${username}`}>
          <SelectValue placeholder="Set plan…" />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(CHOICE_LABELS) as PlanChoice[]).map((key) => (
            <SelectItem key={key} value={key}>
              {CHOICE_LABELS[key]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button size="sm" variant="outline" onClick={apply} disabled={!choice || isPending}>
        {isPending ? "Saving…" : "Apply"}
      </Button>
    </div>
  );
}
