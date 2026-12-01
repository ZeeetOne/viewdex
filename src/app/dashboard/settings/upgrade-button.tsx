"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UpgradeButton({ label }: { label: string }) {
  const [isLoading, setIsLoading] = useState(false);

  const startCheckout = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/payments/checkout", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.redirectUrl) {
        throw new Error(data.error || "Could not start the payment");
      }
      // Midtrans hosted payment page; it returns to /dashboard/settings
      window.location.href = data.redirectUrl;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start the payment");
      setIsLoading(false);
    }
  };

  return (
    <Button onClick={startCheckout} disabled={isLoading}>
      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {label}
    </Button>
  );
}
