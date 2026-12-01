-- Trigram GIN indexes for the media search, which runs
-- ILIKE '%term%' on title and notes and cannot use a B-tree index.
--
-- Already applied to production on 2026-12-01 through the Supabase MCP server
-- as trigram_search_indexes. Nothing in this repo runs this file; it is kept
-- as a record and is safe to re-run.
--
-- The same indexes are declared in prisma/schema.prisma (same names), so
-- `prisma db push` keeps them instead of dropping them as unknown.

create extension if not exists pg_trgm with schema extensions;

create index if not exists "MediaItem_title_trgm_idx"
  on public."MediaItem" using gin ("title" extensions.gin_trgm_ops);
create index if not exists "MediaItem_notes_trgm_idx"
  on public."MediaItem" using gin ("notes" extensions.gin_trgm_ops);
