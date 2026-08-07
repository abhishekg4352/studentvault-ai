-- ============================================================================
-- Indexes matching the actual workspace query patterns.
--
-- The existing indexes each cover part of a query, so Postgres reads one and
-- then filters and sorts the remainder. These composites match the real access
-- paths exactly.
--
-- Purely a performance change: no schema, policy or behaviour change.
-- ============================================================================

-- listNotes() filters on (user_id, document_id) and orders by updated_at desc.
-- workspace_notes_user_idx covers (user_id, updated_at) and
-- workspace_notes_document_idx covers (document_id); neither serves the whole
-- query, so notes are re-sorted on every workspace open.
create index if not exists workspace_notes_user_doc_updated_idx
  on public.workspace_notes (user_id, document_id, updated_at desc);

-- listAnnotations() filters on (user_id, document_id); the existing index
-- covers that, but annotations are rendered in document order, so include the
-- offset to avoid a sort on every render.
create index if not exists document_annotations_user_doc_offset_idx
  on public.document_annotations (user_id, document_id, start_offset);

-- getProgress() is a per-user, per-document point lookup. workspace_progress
-- is indexed on user_id alone, so the document filter is a scan within the
-- user's rows.
create index if not exists workspace_progress_user_doc_idx
  on public.workspace_progress (user_id, document_id);
