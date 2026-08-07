import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { logError } from "@/lib/logger";
import { assertOwnedDocument } from "@/lib/workspace/assert-owner";
import {
  generateFlashcards,
  generateNotes,
  generateQuestions,
  generateSummary,
} from "@/lib/workspace/ai";
import { jsonOk } from "@/lib/response";
import type {
  FlashcardsResult,
  NotesResult,
  QuestionsResult,
  SummaryResult,
} from "@/types/workspace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  action: z.enum(["summary", "notes", "questions", "flashcards"]),
  regenerate: z.boolean().default(false),
});

const GENERATORS = {
  summary: generateSummary,
  notes: generateNotes,
  questions: generateQuestions,
  flashcards: generateFlashcards,
} as const;

/**
 * POST /api/workspace/[id] — generate a workspace AI output.
 *
 * Each action runs a model completion over the document, so this carries the
 * AI limit. Results are cached in workspace_outputs; `regenerate` forces a new
 * completion and is therefore the expensive path.
 */
export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ userId, params, body }) => {
    const document = await assertOwnedDocument(params.id, userId);

    try {
      const payload: SummaryResult | NotesResult | QuestionsResult | FlashcardsResult =
        await GENERATORS[body.action](document, { regenerate: body.regenerate });

      return jsonOk(payload);
    } catch (err) {
      logError(`workspace:${body.action}`, err);
      throw upstreamFailure("Could not generate that yet. Please try again.");
    }
  },
});
