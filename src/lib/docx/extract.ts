import mammoth from "mammoth";

const MAX_CHARS = 12000;

export interface ExtractedDocx {
  text: string;
  truncated: boolean;
  sourceChars: number;
}

/**
 * Extracts raw text from a modern .docx file (OOXML).
 *
 * mammoth reads the OOXML zip format used by .docx and .dotx. It does not
 * read the legacy binary .doc format (pre-2007) — there is no good pure-JS
 * library for that without a much heavier dependency, so .doc uploads are
 * accepted for storage but are not text-extracted, same as they were before
 * this change. This is a real, stated limitation, not a silent gap.
 */
export async function extractTextFromDocx(
  buffer: Buffer
): Promise<ExtractedDocx> {
  const result = await mammoth.extractRawText({ buffer });

  const cleaned = result.value
    .replace(/\s+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  const sourceChars = cleaned.length;
  const truncated = sourceChars > MAX_CHARS;

  return {
    text: truncated ? cleaned.slice(0, MAX_CHARS) : cleaned,
    truncated,
    sourceChars,
  };
}
