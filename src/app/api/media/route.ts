import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { createMediaSchema, mediaQuerySchema } from "@/lib/validations";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = mediaQuerySchema.safeParse(Object.fromEntries(searchParams));
    if (!query.success) {
      return NextResponse.json(
        { error: query.error.issues[0].message },
        { status: 400 }
      );
    }
    const { type, types, category, status, search, sortBy, sortOrder, limit, offset } =
      query.data;

    const where: Prisma.MediaItemWhereInput = {
      userId: user.id,
      type: type ?? (types?.length ? { in: types } : undefined),
      category,
      status,
    };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { altTitles: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { notes: { contains: search, mode: "insensitive" } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.mediaItem.findMany({
        where,
        // id as a tiebreaker keeps offset pages stable when sort values match
        orderBy: [{ [sortBy]: sortOrder }, { id: "asc" }],
        skip: offset,
        take: limit,
      }),
      prisma.mediaItem.count({ where }),
    ]);

    const nextOffset = offset + items.length < total ? offset + items.length : null;

    return NextResponse.json({ items, total, nextOffset });
  } catch (error) {
    console.error("Get media error:", error);
    return NextResponse.json(
      { error: "Failed to fetch media" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const result = createMediaSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }
    const validatedData = result.data;

    const { totalUnits } = validatedData;
    let { progress, status } = validatedData;
    if (totalUnits && progress > totalUnits) {
      progress = totalUnits;
    }
    if (totalUnits && status === "COMPLETED") {
      progress = totalUnits;
    } else if (totalUnits && progress >= totalUnits && status === "IN_PROGRESS") {
      status = "COMPLETED";
    }
    const now = new Date();

    const media = await prisma.mediaItem.create({
      data: {
        userId: user.id,
        title: validatedData.title,
        altTitles: validatedData.altTitles?.trim() || null,
        description: validatedData.description?.trim() || null,
        websiteUrl: validatedData.websiteUrl || null,
        type: validatedData.type,
        category: validatedData.category,
        imageUrl: validatedData.imageUrl || null,
        totalUnits,
        status,
        progress,
        rating: validatedData.rating,
        notes: validatedData.notes,
        startedAt: status === "IN_PROGRESS" || status === "COMPLETED" ? now : null,
        completedAt: status === "COMPLETED" ? now : null,
      },
    });

    return NextResponse.json(media, { status: 201 });
  } catch (error) {
    console.error("Create media error:", error);
    return NextResponse.json(
      { error: "Failed to create media" },
      { status: 500 }
    );
  }
}
