import "server-only";

/**
 * Produces a Supabase Storage-safe object key segment from a user-supplied
 * filename.
 *
 * Storage keys are S3-compatible and reject characters outside a fairly
 * narrow safe set. Confirmed in production: uploading "Signals-4[1].pdf"
 * failed with `Invalid key: .../Signals-4[1].pdf` because `[` and `]` are not
 * permitted key characters. The vault upload route separately relied on
 * `validateDocumentName`, whose blocklist (`\/:*?"<>|` and control chars) also
 * does not cover `[`, `]`, `#`, `%`, `&` and others — the same failure was
 * latent there too, just never triggered by a matching filename.
 *
 * A blocklist is the wrong shape for this problem: every character it
 * doesn't happen to name is treated as safe, so gaps are found in production
 * one character at a time. This is an allowlist instead — only letters,
 * digits, dot, dash and underscore survive; everything else is replaced with
 * a dash. That is a superset guarantee ("definitely safe") rather than a
 * subset one ("safe as far as we've checked").
 *
 * This only guarantees the result is a valid storage key. It says nothing
 * about display quality — `validateDocumentName` in `@/lib/vault/validation`
 * is the separate, unrelated check used for the rename flow, and is
 * unaffected by this function.
 */
export function sanitizeStorageFilename(
  originalName: string,
  fallbackBase: string
): string {
  const trimmed = originalName.trim();
  const lastDot = trimmed.lastIndexOf(".");
  const hasExtension = lastDot > 0 && lastDot < trimmed.length - 1;

  const rawBase = hasExtension ? trimmed.slice(0, lastDot) : trimmed;
  const rawExt = hasExtension ? trimmed.slice(lastDot + 1) : "";

  const safeBase = rawBase
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 150);

  // Extensions drive MIME/type inference elsewhere in the app, so keep it
  // alphanumeric only rather than allowing it to be stripped by a stray
  // unsafe character.
  const safeExt = rawExt.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10);

  const base = safeBase || fallbackBase;

  return safeExt ? `${base}.${safeExt}` : base;
}
