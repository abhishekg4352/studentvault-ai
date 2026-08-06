-- Private subject folders: users only see their own uploaded papers.
-- Replaces the old community "view all papers" policy.

DROP POLICY IF EXISTS "Authenticated users can view all papers"
  ON public.previous_papers;

CREATE POLICY "Users can view own papers"
  ON public.previous_papers FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);
