import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { createOrderId, createSnapTransaction } from "@/lib/midtrans";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limited = await rateLimit("checkout", authUser.id);
    if (limited) return limited;

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, email: true, username: true },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const origin = new URL(request.url).origin;
    const { redirectUrl } = await createSnapTransaction({
      orderId: createOrderId(user.id),
      email: user.email,
      username: user.username,
      // Midtrans appends order_id, status_code and transaction_status
      finishUrl: `${origin}/dashboard/settings`,
    });

    return NextResponse.json({ redirectUrl });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Could not start the payment. Please try again." },
      { status: 502 }
    );
  }
}
