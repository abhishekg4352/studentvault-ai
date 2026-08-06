-- Saved generated tests & exams (reopen later).

CREATE TABLE IF NOT EXISTS public.generated_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('test', 'exam')),
  title TEXT NOT NULL,
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS generated_papers_user_subject_idx
  ON public.generated_papers(user_id, subject);

ALTER TABLE public.generated_papers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own generated papers"
  ON public.generated_papers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own generated papers"
  ON public.generated_papers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own generated papers"
  ON public.generated_papers FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
