import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { SettingsForm } from "./settings-form";
import { isPremium } from "@/lib/plan";
import { PREMIUM_DAYS, PREMIUM_PRICE_IDR, userIdFromOrderId } from "@/lib/midtrans";
import { applyPremiumPayment, type PaymentResult } from "@/lib/payments";
import { UpgradeButton } from "./upgrade-button";
import { PremiumBadge } from "@/components/plan-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your account settings",
};

const priceLabel = `Rp${PREMIUM_PRICE_IDR.toLocaleString("id-ID")} / ${PREMIUM_DAYS} hari`;

// Midtrans returns here with ?order_id=...; confirm the order with Midtrans
// so Premium applies even before (or without) the notification webhook
async function confirmReturningPayment(
  orderId: string | undefined,
  userId: string
): Promise<PaymentResult | null> {
  if (!orderId || userIdFromOrderId(orderId) !== userId) return null;
  try {
    return await applyPremiumPayment(orderId);
  } catch (error) {
    console.error("Confirm payment error:", error);
    return null;
  }
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string | string[] }>;
}) {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    redirect("/login");
  }

  const { order_id } = await searchParams;
  const payment = await confirmReturningPayment(
    Array.isArray(order_id) ? order_id[0] : order_id,
    authUser.id
  );

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
      avatarUrl: true,
      usernameChangedAt: true,
      plan: true,
      planExpiresAt: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  const { plan, planExpiresAt, ...profile } = user;
  const premium = isPremium({ plan, planExpiresAt });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account settings</p>
      </div>

      {payment && (
        <div
          role="status"
          className={`rounded-lg border p-4 text-sm ${
            payment.result === "applied" || payment.result === "already_applied"
              ? "border-green-600/40 bg-green-600/10"
              : "border-amber-500/40 bg-amber-500/10"
          }`}
        >
          {payment.result === "applied" || payment.result === "already_applied"
            ? "Pembayaran berhasil. Premium kamu sudah aktif."
            : payment.result === "unpaid" && payment.transactionStatus === "pending"
              ? "Pembayaran belum selesai. Selesaikan pembayaran lalu muat ulang halaman ini; Premium aktif otomatis setelah pembayaran diterima."
              : "Pembayaran tidak selesai atau dibatalkan. Kamu bisa mencoba lagi."}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Plan
            {premium ? <PremiumBadge /> : <Badge variant="secondary">Free</Badge>}
          </CardTitle>
          <CardDescription>
            {premium
              ? planExpiresAt
                ? `Premium is active until ${planExpiresAt.toLocaleDateString()}.`
                : "Premium is active."
              : plan === "PREMIUM" && planExpiresAt
                ? `Your Premium plan ended on ${planExpiresAt.toLocaleDateString()}.`
                : "Premium unlocks AI commands to update your list in plain language."}
          </CardDescription>
        </CardHeader>
        {!(premium && planExpiresAt === null) && (
          <CardContent className="space-y-2">
            <UpgradeButton
              label={premium ? `Perpanjang ${PREMIUM_DAYS} hari` : "Upgrade ke Premium"}
            />
            <p className="text-xs text-muted-foreground">
              {priceLabel} · bayar sekali via QRIS atau GoPay, tanpa tagihan otomatis
            </p>
          </CardContent>
        )}
      </Card>

      <SettingsForm user={profile} />
    </div>
  );
}
