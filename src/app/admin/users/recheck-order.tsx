"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recheckOrder } from "./actions";

export function RecheckOrder() {
  const [orderId, setOrderId] = useState("");
  const [isPending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const result = await recheckOrder(orderId);
      if (result.ok) {
        toast.success(result.message);
        setOrderId("");
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <Input
        value={orderId}
        onChange={(e) => setOrderId(e.target.value)}
        placeholder="Midtrans order id, e.g. vdx-…"
        maxLength={50}
        className="sm:w-96"
        aria-label="Midtrans order id"
      />
      <Button type="submit" variant="secondary" disabled={!orderId.trim() || isPending}>
        {isPending ? "Checking…" : "Re-check payment"}
      </Button>
    </form>
  );
}
