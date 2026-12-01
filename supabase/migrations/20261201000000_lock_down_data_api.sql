-- Lock down the Supabase Data API (PostgREST) for the public schema.
--
-- Already applied to production on 2026-12-01 through the Supabase MCP server
-- as two migrations, lock_down_data_api and revoke_data_api_grants. Nothing
-- in this repo runs this file; it is kept as a record and is safe to re-run.
--
-- The app reads and writes everything through Prisma, which connects as the
-- table owner and bypasses RLS. The anon key is public, so anything granted
-- to anon/authenticated here is reachable at /rest/v1/<table>. RLS with no
-- policies denies every row to those roles.

-- User and MediaItem had owner-scoped policies. The UPDATE policy on "User"
-- let a signed-in user change their own "role" to ADMIN through the REST
-- API, and the others allowed writes that skip the app's validation.
drop policy if exists "Users can select their own row" on public."User";
drop policy if exists "Users can insert their own row" on public."User";
drop policy if exists "Users can update their own row" on public."User";
drop policy if exists "Users can delete their own row" on public."User";

drop policy if exists "MediaItem_select_owner" on public."MediaItem";
drop policy if exists "MediaItem_insert_owner" on public."MediaItem";
drop policy if exists "MediaItem_update_owner" on public."MediaItem";
drop policy if exists "MediaItem_delete_owner" on public."MediaItem";

alter table public."User" enable row level security;
alter table public."MediaItem" enable row level security;

-- Tables outside prisma/schema.prisma that had RLS off (may not exist in a
-- database built from the Prisma schema)
alter table if exists public."AiUsageLog" enable row level security;
alter table if exists public."Subscription" enable row level security;
alter table if exists public."WebhookEvent" enable row level security;

-- Also revoke the grants, so the tables are not even visible in the REST or
-- GraphQL schema (Security Advisor lints 0026/0027). New tables created by
-- postgres (Prisma) no longer get anon/authenticated grants by default.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
