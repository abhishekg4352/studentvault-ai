-- ============================================================================
-- Restore the vault and papers storage buckets.
--
-- Verified live via the Storage API (GET /storage/v1/bucket) that this
-- project currently has ZERO buckets, despite phase1_init.sql inserting both
-- via `INSERT INTO storage.buckets ... ON CONFLICT (id) DO NOTHING`. Given
-- this project's schema was built through a mix of manual SQL execution and
-- partial migration application (established earlier in this project's
-- history), that original insert evidently never took effect, or the
-- buckets were removed at some point since.
--
-- This re-asserts the exact same bucket configuration already declared in
-- phase1_init.sql — same ids, same public=false, same size limits. Nothing
-- new is invented here. ON CONFLICT DO NOTHING makes this safe to run
-- regardless of current state: a no-op if the buckets already exist, and
-- restorative if they don't.
--
-- The existing storage.objects RLS policies (also in phase1_init.sql,
-- already idempotent) reference these bucket ids directly and need no
-- changes — they will simply start applying again once the buckets exist.
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('vault', 'vault', false, 104857600),
  ('papers', 'papers', false, 52428800)
ON CONFLICT (id) DO NOTHING;
