import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { TrackStatus } from "@prisma/client";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const groups = await prisma.mediaItem.groupBy({
      by: ["status"],
      where: { userId: user.id },
      _count: { _all: true },
    });

    const byStatus = Object.fromEntries(
      Object.values(TrackStatus).map((status) => [status, 0])
    ) as Record<TrackStatus, number>;
    for (const group of groups) {
      byStatus[group.status] = group._count._all;
    }

    const total = groups.reduce((sum, group) => sum + group._count._all, 0);

    return NextResponse.json({ total, byStatus });
  } catch (error) {
    console.error("Get media stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch media stats" },
      { status: 500 }
    );
  }
}
