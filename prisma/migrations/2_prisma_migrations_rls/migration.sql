-- Prisma's own bookkeeping table lives in public, so keep it out of the
-- Supabase Data API too (RLS with no policies; grants revoked on Supabase).
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  -- The table is missing in Prisma's shadow database, while roles are
  -- cluster-wide, so check both.
  IF to_regclass('"_prisma_migrations"') IS NOT NULL
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "_prisma_migrations" FROM anon, authenticated;
  END IF;
END
$$;
