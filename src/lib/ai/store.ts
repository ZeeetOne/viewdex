import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { CommandStore, MediaSearch, MediaSummary } from "@/lib/ai/command";

// Minimum pg_trgm word similarity for a typo-tolerant match
const FUZZY_THRESHOLD = 0.35;

// Search bound to one user: every query filters on userId, so the model
// can't reach another user's entries whatever it asks for
export function prismaCommandStore(userId: string): CommandStore {
  return {
    async search({ query, type, category, status, limit }: MediaSearch) {
      const filters: Prisma.Sql[] = [Prisma.sql`"userId" = ${userId}`];
      if (type) filters.push(Prisma.sql`"type" = ${type}::"MediaType"`);
      if (category) filters.push(Prisma.sql`"category" = ${category}::"MediaCategory"`);
      if (status) filters.push(Prisma.sql`"status" = ${status}::"TrackStatus"`);

      if (!query) {
        return prisma.$queryRaw<MediaSummary[]>`
          SELECT "id", "title", "altTitles", "type", "category", "status",
                 "progress", "totalUnits", "rating"
          FROM "MediaItem"
          WHERE ${Prisma.join(filters, " AND ")}
          ORDER BY "updatedAt" DESC, "id"
          LIMIT ${limit}`;
      }

      // Substring match, or a close-enough trigram match for typos;
      // pg_trgm lives in the "extensions" schema on Supabase
      const score = Prisma.sql`GREATEST(
        "extensions".word_similarity(${query}, "title"),
        "extensions".word_similarity(${query}, COALESCE("altTitles", '')),
        CASE WHEN strpos(lower("title"), lower(${query})) > 0
               OR strpos(lower(COALESCE("altTitles", '')), lower(${query})) > 0
             THEN 1 ELSE 0 END
      )`;
      return prisma.$queryRaw<MediaSummary[]>`
        SELECT "id", "title", "altTitles", "type", "category", "status",
               "progress", "totalUnits", "rating"
        FROM (
          SELECT *, ${score} AS "score" FROM "MediaItem"
          WHERE ${Prisma.join(filters, " AND ")}
        ) AS "scored"
        WHERE "score" >= ${FUZZY_THRESHOLD}
        ORDER BY "score" DESC, lower("title") = lower(${query}) DESC, "updatedAt" DESC
        LIMIT ${limit}`;
    },
  };
}
