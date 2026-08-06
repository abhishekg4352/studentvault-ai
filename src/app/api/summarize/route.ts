import { z } from "zod";

import {
  createRoute,
  assertDocumentOwner,
  RATE_LIMITS,
  unprocessable,
  upstreamFailure,
} from "@/lib/api";
import { logError } from "@/lib/logger";
import { downloadPdfFromStorage } from "@/lib/pdf/storage";
import { extractTextFromPdf } from "@/lib/pdf/extract";
import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { coerceStringArray } from "@/lib/utils";
import {
  SUMMARIZE_SYSTEM_PROMPT,
  buildSummarizeUserPrompt,
} from "@/lib/ai/prompts/summarize";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  documentId: z.string().uuid("documentId must be a valid id"),
});

interface SummarizableDocument {
  storage_path: string | null;
  mime_type: string | null;
}

function parseSummaryJson(raw: string): {
  summary: string;
  keyConcepts: string[];
  examTopics: string[];
  practiceQuestions: string[];
} {
  const obj = parseJsonObjectFromModel(raw);

  return {
    summary: typeof obj.summary === "string" ? obj.summary.trim() : "",
    keyConcepts: coerceStringArray(obj.keyConcepts).slice(0, 10),
    examTopics: coerceStringArray(obj.examTopics).slice(0, 7),
    practiceQuestions: coerceStringArray(obj.practiceQuestions).slice(0, 5),
  };
}

/** POST /api/summarize — summarise a PDF the caller owns. */
export const POST = createRoute({
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ supabase, userId, body }) => {
    // Ownership is asserted before the storage path is read, so the path is
    // always derived server-side from a row the caller owns. A document that
    // exists but belongs to someone else raises 404, not 403, so ids stay
    // non-enumerable.
    const doc = await assertDocumentOwner<SummarizableDocument>(
      supabase,
      body.documentId,
      userId,
      "storage_path, mime_type"
    );

    if (doc.mime_type !== "application/pdf") {
      throw unprocessable("Only PDF documents can be summarized");
    }

    if (!doc.storage_path) {
      throw unprocessable("This document has no stored file to summarize");
    }

    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await downloadPdfFromStorage(doc.storage_path);
    } catch (err) {
      logError("summarize:download", err);
      throw upstreamFailure("Could not read the stored file. Please try again.");
    }

    let extracted;
    try {
      extracted = await extractTextFromPdf(pdfBuffer);
    } catch (err) {
      logError("summarize:extract", err);
      throw unprocessable("Could not read text from this PDF.");
    }

    if (!extracted.text || extracted.text.length < 20) {
      throw unprocessable(
        "PDF appears to be empty or contains no extractable text (may be scanned/image-based)."
      );
    }

    let fullRaw = "";
    try {
      const provider = await getProvider();
      const userPrompt = buildSummarizeUserPrompt(
        extracted.text,
        extracted.truncated
      );

      for await (const delta of provider.chat(
        [{ role: "user", content: userPrompt }],
        { system: SUMMARIZE_SYSTEM_PROMPT, temperature: 0.3, format: "json" }
      )) {
        fullRaw += delta;
      }
    } catch (err) {
      // Provider errors can carry keys, endpoints and quota details.
      logError("summarize:provider", err);
      throw upstreamFailure("Could not reach the AI provider. Please try again.");
    }

    let parsed;
    try {
      parsed = parseSummaryJson(fullRaw);
    } catch (err) {
      logError("summarize:parse", err);
      throw upstreamFailure("The AI returned an unusable summary. Please try again.");
    }

    return jsonOk({
      ...parsed,
      truncated: extracted.truncated,
      sourceChars: extracted.sourceChars,
    });
  },
});
