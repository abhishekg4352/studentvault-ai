-- ============================================================================
-- Fix: profiles SELECT policy exposed every user's email address.
--
-- The original policy from 20250101000000_phase1_init.sql was:
--   CREATE POLICY "Users can view all profiles"
--     ON public.profiles FOR SELECT TO authenticated USING (true);
--
-- public.profiles stores email, full_name, institution and major, so any
-- authenticated account could read the full user directory — a single signup
-- was enough to enumerate every user's email.
--
-- The application only ever reads the caller's own profile
-- (src/app/(app)/layout.tsx and src/lib/dashboard/engine.ts both filter by
-- .eq("id", user.id)), and nothing joins profiles onto another user's rows,
-- so scoping the policy to the owner is behaviour-preserving.
-- ============================================================================

drop policy if exists "Users can view all profiles" on public.profiles;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);
