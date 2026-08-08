/**
 * Internal error codes for the document upload / Smart Vault indexing
 * pipeline.
 *
 * The user-facing message stays short and friendly; this code is what goes
 * into server logs alongside the underlying error so a failure is
 * diagnosable from the code itself, not from re-deriving it each time from a
 * generic "failed to index" message.
 *
 * Only codes for pipeline stages that actually exist in this codebase are
 * defined here. There is no chunking or embedding pipeline implemented —
 * "indexing" here means the AI analysis/tagging step in
 * lib/library/analyze.ts. Do not add CHUNKING_FAILED / EMBEDDING_FAILED
 * until those stages are real; a code for a stage that doesn't exist is
 * worse than no code.
 */
export const UPLOAD_ERROR_CODES = {
  /** supabase.storage.upload() failed. */
  STORAGE_UPLOAD_FAILED: "STORAGE_UPLOAD_FAILED",
  /** Insert into public.documents failed. */
  DOCUMENT_INSERT_FAILED: "DOCUMENT_INSERT_FAILED",
  /** Insert into public.resources failed (createFileResource / createLinkResource). */
  RESOURCE_INSERT_FAILED: "RESOURCE_INSERT_FAILED",
  /** Text could not be extracted from the uploaded file (PDF/DOCX/etc). */
  FILE_EXTRACTION_FAILED: "FILE_EXTRACTION_FAILED",
  /** The AI analysis/tagging step (analyzeResource) failed as a whole. */
  INDEXING_FAILED: "INDEXING_FAILED",
} as const;

export type UploadErrorCode = keyof typeof UPLOAD_ERROR_CODES;
