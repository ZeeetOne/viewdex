import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  PREMIUM_DAYS,
  PREMIUM_PRICE_IDR,
  getTransactionStatus,
  isPaid,
  userIdFromOrderId,
} from "@/lib/midtrans";

const DAY_MS = 24 * 60 * 60 * 1000;

export type PaymentResult =
  | { result: "applied"; planExpiresAt: Date }
  | { result: "already_applied" }
  | { result: "unpaid"; transactionStatus: string }
  | { result: "ignored"; reason: string };

// Grants or extends Premium for a paid order. The status always comes from
// Midtrans itself, never from the caller, and each order counts once
// (WebhookEvent's unique provider + eventId), so the notification webhook
// and the return page can both call this safely, in any order.
export async function applyPremiumPayment(orderId: string): Promise<PaymentResult> {
  const userId = userIdFromOrderId(orderId);
  if (!userId) return { result: "ignored", reason: "not a viewdex order" };

  const status = await getTransactionStatus(orderId);
  if (!status) return { result: "ignored", reason: "unknown order" };
  if (!isPaid(status)) {
    return { result: "unpaid", transactionStatus: status.transaction_status };
  }

  if (
    Number(status.gross_amount) !== PREMIUM_PRICE_IDR ||
    (status.currency !== undefined && status.currency !== "IDR")
  ) {
    console.error("Midtrans order with unexpected amount", {
      orderId,
      grossAmount: status.gross_amount,
      currency: status.currency,
    });
    return { result: "ignored", reason: "unexpected amount" };
  }

  // Never store the signature
  const { signature_key: _signature, ...payload } = status;
  void _signature;

  try {
    const planExpiresAt = await prisma.$transaction(async (tx) => {
      // Fails with P2002 if this order was already applied
      await tx.webhookEvent.create({
        data: {
          provider: "midtrans",
          eventId: `${orderId}:paid`,
          payload: payload as Prisma.InputJsonObject,
        },
      });

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { plan: true, planExpiresAt: true },
      });
      if (!user) throw new Error(`User ${userId} not found for order ${orderId}`);

      // Paying early extends from the current end date instead of losing
      // the remaining days. A plan with no expiry stays that way.
      if (user.plan === "PREMIUM" && user.planExpiresAt === null) {
        return null;
      }
      const now = Date.now();
      const currentEnd =
        user.plan === "PREMIUM" && user.planExpiresAt && user.planExpiresAt.getTime() > now
          ? user.planExpiresAt.getTime()
          : now;
      const newEnd = new Date(currentEnd + PREMIUM_DAYS * DAY_MS);

      await tx.user.update({
        where: { id: userId },
        data: { plan: "PREMIUM", planExpiresAt: newEnd },
      });
      await tx.subscription.upsert({
        where: { userId },
        create: {
          userId,
          provider: "midtrans",
          status: "active",
          currentPeriodEnd: newEnd,
        },
        update: {
          provider: "midtrans",
          status: "active",
          currentPeriodEnd: newEnd,
        },
      });
      return newEnd;
    },
    // The webhook and the return page can confirm the same order at once;
    // the second transaction waits on the first one's unique-key lock
    { maxWait: 10_000, timeout: 15_000 });

    return planExpiresAt
      ? { result: "applied", planExpiresAt }
      : { result: "already_applied" };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { result: "already_applied" };
    }
    throw error;
  }
}
