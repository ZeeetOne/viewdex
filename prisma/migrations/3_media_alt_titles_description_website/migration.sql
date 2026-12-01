-- Alternative titles, a description and the site where an entry is watched
-- or read. All nullable, so existing rows are unchanged.
ALTER TABLE "MediaItem" ADD COLUMN "altTitles" TEXT,
ADD COLUMN "description" TEXT,
ADD COLUMN "websiteUrl" TEXT;

-- Search matches these with ILIKE '%...%', like title and notes
CREATE INDEX "MediaItem_altTitles_trgm_idx" ON "MediaItem" USING GIN ("altTitles" "extensions".gin_trgm_ops);

CREATE INDEX "MediaItem_description_trgm_idx" ON "MediaItem" USING GIN ("description" "extensions".gin_trgm_ops);
