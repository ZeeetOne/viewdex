import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { isPremium } from "@/lib/plan";

type PremiumCheck =
  | { user: { id: string }; error: null }
  | { user: null; error: NextResponse };

// For API route handlers behind Premium. The plan is always read from the
// database, never from the request.
export async function requirePremium(): Promise<PremiumCheck> {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    return {
      user: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { id: true, plan: true, planExpiresAt: true },
  });

  if (!user || !isPremium(user)) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "This feature requires Premium.", code: "PREMIUM_REQUIRED" },
        { status: 403 }
      ),
    };
  }

  return { user: { id: user.id }, error: null };
}
