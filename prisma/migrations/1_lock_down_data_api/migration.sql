-- Lock down the Supabase Data API (PostgREST/GraphQL) for the public schema.
-- The app only uses Prisma, which connects as the table owner and bypasses
-- RLS. RLS with no policies plus revoked grants means the public anon key
-- cannot read or write any table. (Issue #10; applied to production on
-- 2026-12-01 before this migration existed, so it is marked as applied.)

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MediaItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Subscription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WebhookEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AiUsageLog" ENABLE ROW LEVEL SECURITY;

-- anon/authenticated only exist on Supabase; skip on plain Postgres (local
-- development, Prisma's shadow database).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
    -- Tables are created by postgres (Prisma connects as postgres through
    -- the Supabase pooler), so change postgres's defaults explicitly.
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
      ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
        REVOKE ALL ON TABLES FROM anon, authenticated;
      ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
        REVOKE ALL ON SEQUENCES FROM anon, authenticated;
    END IF;
  END IF;
END
$$;
