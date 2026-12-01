import { prisma } from "@/lib/db";
import { usernameSchema } from "@/lib/validations";
import { NextResponse } from "next/server";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  try {
    const limited = await rateLimit("checkUsername", getClientIp(request));
    if (limited) return limited;

    const { searchParams } = new URL(request.url);
    const rawUsername = searchParams.get("username");

    if (!rawUsername) {
      return NextResponse.json(
        { error: "Username is required" },
        { status: 400 }
      );
    }

    // Validate format and normalize case
    const result = usernameSchema.safeParse(rawUsername);
    if (!result.success) {
      return NextResponse.json({
        available: false,
        reason: result.error.issues[0].message,
      });
    }
    const username = result.data;

    // Check if username exists
    const existingUser = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });

    return NextResponse.json({
      available: !existingUser,
      reason: existingUser ? "Username is already taken" : null,
    });
  } catch {
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
