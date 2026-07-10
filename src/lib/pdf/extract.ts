import type { SummaryResult } from "@/types/summarize";

import pdfParse from "pdf-parse/lib/pdf-parse";


const MAX_CHARS = 12000;

export interface ExtractedPdf {
  text: string;
  truncated: boolean;
  sourceChars: number;
}

export async function extractTextFromPdf(
  buffer: Buffer
): Promise<ExtractedPdf> {
  console.log("[DIAG] extractTextFromPdf() called, buffer.length =", buffer.length);
  console.time("[DIAG] pdfParse");
  
  let result;
  try {
    result = await pdfParse(buffer);
    console.log("[DIAG] extractTextFromPdf: pdfParse() OK, result.text.length =", result.text?.length ?? 0);
  } catch (e) {
    console.error("[DIAG] *** CATCH: pdfParse() threw ***");
    console.error("[DIAG] Exception:", e);
    console.error("[DIAG] Stack:", (e as Error).stack);
    throw e;
  } finally {
    console.timeEnd("[DIAG] pdfParse");
  }

  console.log("[DIAG] extractTextFromPdf: cleaning text");
  const cleaned = result.text
    .replace(/\s+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  const sourceChars = cleaned.length;
  const truncated = sourceChars > MAX_CHARS;
  console.log("[DIAG] extractTextFromPdf: cleaned.length =", cleaned.length, ", truncated =", truncated);

  return {
    text: truncated ? cleaned.slice(0, MAX_CHARS) : cleaned,
    truncated,
    sourceChars,
  };
}

export function emptySummary(
  truncated: boolean,
  sourceChars: number
): SummaryResult {
  return {
    summary: "",
    keyConcepts: [],
    examTopics: [],
    practiceQuestions: [],
    truncated,
    sourceChars,
  };
}