import type { MediaItem, Prisma } from "@prisma/client";
import type { CreateMediaInput, UpdateMediaInput } from "@/lib/validations";

// Shared by PATCH /api/media/[id] and the AI command feature, so both apply
// the same progress/status rules.
export function resolveMediaUpdate(
  existing: MediaItem,
  data: UpdateMediaInput,
  now: Date = new Date()
): Prisma.MediaItemUpdateInput {
  const updateData: Record<string, unknown> = { ...data };
  if (data.imageUrl !== undefined) {
    updateData.imageUrl = data.imageUrl || null;
  }
  // Cleared fields are stored as null, not ""
  for (const field of ["altTitles", "description", "websiteUrl"] as const) {
    if (data[field] !== undefined) {
      updateData[field] = data[field]?.trim() || null;
    }
  }

  // Resolve the values the item will have after this update, so checks use
  // the new totalUnits/progress instead of the stale ones in the database
  const totalUnits =
    data.totalUnits !== undefined ? data.totalUnits : existing.totalUnits;
  let progress = data.progress ?? existing.progress;
  // The edit form always sends status, so only treat it as a user choice
  // when it actually differs from the current one
  const statusChanged =
    data.status !== undefined && data.status !== existing.status;
  let status = data.status ?? existing.status;

  if (totalUnits && progress > totalUnits) {
    progress = totalUnits;
  }

  if (!statusChanged) {
    if (totalUnits && progress >= totalUnits) {
      // Reached the end (e.g. via +1 button)
      status = "COMPLETED";
    } else if (status === "COMPLETED" && totalUnits && progress < totalUnits) {
      // Progress went back or totalUnits grew (new season/chapters)
      status = "IN_PROGRESS";
    } else if (status === "PLANNED" && progress > existing.progress) {
      status = "IN_PROGRESS";
    }
  } else if (status === "IN_PROGRESS" && totalUnits && progress >= totalUnits) {
    status = "COMPLETED";
  } else if (status === "COMPLETED" && totalUnits) {
    // Marking as completed fills the progress
    progress = totalUnits;
  }

  updateData.progress = progress;
  updateData.status = status;

  if ((status === "IN_PROGRESS" || status === "COMPLETED") && !existing.startedAt) {
    updateData.startedAt = now;
  }

  if (status === "COMPLETED" && existing.status !== "COMPLETED") {
    updateData.completedAt = now;
  } else if (status !== "COMPLETED" && existing.completedAt) {
    updateData.completedAt = null;
  }

  return updateData as Prisma.MediaItemUpdateInput;
}

// Used by POST /api/media and the AI command feature
export function buildMediaCreateData(
  userId: string,
  data: CreateMediaInput,
  now: Date = new Date()
): Prisma.MediaItemUncheckedCreateInput {
  const { totalUnits } = data;
  let { progress, status } = data;
  if (totalUnits && progress > totalUnits) {
    progress = totalUnits;
  }
  if (totalUnits && status === "COMPLETED") {
    progress = totalUnits;
  } else if (totalUnits && progress >= totalUnits && status === "IN_PROGRESS") {
    status = "COMPLETED";
  }

  return {
    userId,
    title: data.title,
    altTitles: data.altTitles?.trim() || null,
    description: data.description?.trim() || null,
    websiteUrl: data.websiteUrl || null,
    type: data.type,
    category: data.category,
    imageUrl: data.imageUrl || null,
    totalUnits,
    status,
    progress,
    rating: data.rating,
    notes: data.notes,
    startedAt: status === "IN_PROGRESS" || status === "COMPLETED" ? now : null,
    completedAt: status === "COMPLETED" ? now : null,
  };
}
