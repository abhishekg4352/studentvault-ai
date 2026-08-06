-- Trash: soft-delete support for papers & saved generated papers (7-day retention).

ALTER TABLE public.previous_papers
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE public.generated_papers
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_papers_deleted_at
  ON public.previous_papers(deleted_at);

CREATE INDEX IF NOT EXISTS idx_generated_papers_deleted_at
  ON public.generated_papers(deleted_at);
