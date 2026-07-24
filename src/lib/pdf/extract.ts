import type { SummaryResult } from "@/types/workspace";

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
  let result;
  try {
    result = await pdfParse(buffer);
  } catch (e) {
    throw e;
  }

  const cleaned = result.text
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