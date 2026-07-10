export const DOCUMENT_NAME_MIN_LENGTH = 1;
export const DOCUMENT_NAME_MAX_LENGTH = 255;

export interface DocumentNameValidation {
  ok: boolean;
  trimmed: string;
  error?: string;
}

export function validateDocumentName(raw: unknown): DocumentNameValidation {
  if (typeof raw !== "string") {
    return { ok: false, trimmed: "", error: "Name must be a string" };
  }

  const trimmed = raw.trim();

  if (trimmed.length < DOCUMENT_NAME_MIN_LENGTH) {
    return { ok: false, trimmed, error: "Name cannot be empty" };
  }

  if (trimmed.length > DOCUMENT_NAME_MAX_LENGTH) {
    return {
      ok: false,
      trimmed,
      error: `Name must be ${DOCUMENT_NAME_MAX_LENGTH} characters or fewer`,
    };
  }

  if (/[\\/:*?"<>|\x00-\x1f]/.test(trimmed)) {
    return {
      ok: false,
      trimmed,
      error: "Name contains invalid characters",
    };
  }

  return { ok: true, trimmed };
}

export interface PreserveExtensionOptions {
  previousName: string;
  newBaseName: string;
}

export function preserveExtension({
  previousName,
  newBaseName,
}: PreserveExtensionOptions): string {
  const previousExt = previousName.includes(".")
    ? previousName.slice(previousName.lastIndexOf("."))
    : "";

  const cleanedBase = newBaseName.replace(/\.[a-zA-Z0-9]+$/, "").trim();

  if (!previousExt) return cleanedBase;

  return `${cleanedBase}${previousExt}`;
}
