import { z } from "zod";

import { createRoute, RATE_LIMITS, invalidInput, upstreamFailure } from "@/lib/api";
import { logError } from "@/lib/logger";
import { downloadPaperFromStorage } from "@/lib/pdf/papers-storage";
import { extractTextFromPdf } from "@/lib/pdf/extract";
import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { coerceStringArray } from "@/lib/utils";
import {
  buildPaperGenerateUserPrompt,
  PAPER_GENERATE_SYSTEM_PROMPT,
  type PaperGenerateMode,
  type PaperSource,
} from "@/lib/ai/prompts/papers";
import type { PreviousPaper } from "@/lib/supabase/types";
import type { GeneratedPaper, GeneratedQuestion } from "@/types/papers";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PAPERS = 5;
const MAX_SOURCE_CHARS = 26000;

const bodySchema = z.object({
  subject: z.string().trim().min(1, "subject is required").max(120),
  mode: z.enum(["test", "exam"]).default("test"),
  format: z.enum(["mcq", "mixed", "short"]).default("mixed"),
  questionCount: z.number().int().min(3).max(40).optional(),
});

function normalizePaper(raw: string): GeneratedPaper {
  const obj = parseJsonObjectFromModel(raw);
  const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];

  const questions: GeneratedQuestion[] = rawQuestions
    .slice(0, 40)
    .map((q) => {
      const qObj = q as Record<string, unknown> | null;
      const type =
        qObj?.type === "mcq" || qObj?.type === "long" ? qObj.type : "short";
      const question =
        typeof qObj?.question === "string" ? qObj.question.trim() : "";
      const marks =
        typeof qObj?.marks === "number" && qObj.marks > 0
          ? Math.min(20, Math.round(qObj.marks))
          : type === "mcq"
            ? 1
            : 3;

      return {
        type,
        question,
        options: type === "mcq" ? coerceStringArray(qObj?.options).slice(0, 4) : null,
        answer: typeof qObj?.answer === "string" ? qObj.answer.trim() : "",
        marks,
        explanation:
          typeof qObj?.explanation === "string"
            ? qObj.explanation.trim().slice(0, 400)
            : undefined,
      } satisfies GeneratedQuestion;
    })
    .filter((q) => q.question.length > 0);

  if (questions.length === 0) {
    throw new Error("AI returned no valid questions");
  }

  const rawTotal =
    typeof obj.totalMarks === "number" ? Math.round(obj.totalMarks) : 0;
  const sum = questions.reduce((acc, q) => acc + q.marks, 0);

  return {
    title:
      typeof obj.title === "string" && obj.title.trim()
        ? obj.title.trim()
        : "Generated Paper",
    instructions:
      typeof obj.instructions === "string" && obj.instructions.trim()
        ? obj.instructions.trim()
        : "Answer all questions to the best of your ability.",
    durationMinutes:
      typeof obj.durationMinutes === "number" && obj.durationMinutes > 0
        ? Math.min(300, Math.round(obj.durationMinutes))
        : 60,
    totalMarks: rawTotal > 0 ? rawTotal : sum,
    questions,
  };
}

/**
 * POST /api/papers/generate — build a practice paper from the user's own
 * previous-year papers.
 *
 * Rate limited as an AI route: each call runs a full model completion over up
 * to 26k characters of context, so it is one of the most expensive endpoints
 * in the product.
 */
export const POST = createRoute({
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ supabase, userId, body }) => {
    const { subject, format } = body;
    const mode: PaperGenerateMode = body.mode;
    const questionCount =
      body.questionCount ?? (mode === "exam" ? 20 : 10);

    // Load the user's own papers for this subject only (private folders).
    const { data: papers } = (await supabase
      .from("previous_papers")
      .select("*")
      .eq("owner_id", userId)
      .eq("subject", subject)
      .order("created_at", { ascending: false })
      .limit(MAX_PAPERS)) as { data: PreviousPaper[] | null; error: unknown };

    if (!papers || papers.length === 0) {
      throw invalidInput(
        "No papers uploaded for this subject yet. Upload a previous-year paper first."
      );
    }

    // Extract text from the papers, capping total context.
    const sources: PaperSource[] = [];
    let usedChars = 0;
    for (const paper of papers) {
      if (!paper.storage_path || sources.length >= MAX_PAPERS) continue;
      try {
        const buffer = await downloadPaperFromStorage(paper.storage_path);
        const extracted = await extractTextFromPdf(buffer);
        if (extracted.text.length < 20) continue;
        const remaining = MAX_SOURCE_CHARS - usedChars;
        const text =
          extracted.text.length > remaining
            ? extracted.text.slice(0, remaining)
            : extracted.text;
        sources.push({
          title: paper.title,
          year: paper.year,
          examType: paper.exam_type,
          text,
        });
        usedChars += text.length;
        if (usedChars >= MAX_SOURCE_CHARS) break;
      } catch {
        // Skip papers that can't be read (e.g. corrupt files).
      }
    }

    if (sources.length === 0) {
      throw invalidInput(
        "Could not read any of these papers (they may be scanned/image-based PDFs). Upload papers with selectable text."
      );
    }

    // Ask the AI provider to generate the paper.
    let raw = "";
    try {
      const provider = await getProvider();
      const userPrompt = buildPaperGenerateUserPrompt({
        mode,
        subject,
        questionCount,
        format,
        papers: sources,
      });
      for await (const delta of provider.chat(
        [{ role: "user", content: userPrompt }],
        {
          system: PAPER_GENERATE_SYSTEM_PROMPT,
          temperature: mode === "exam" ? 0.5 : 0.3,
          format: "json",
        }
      )) {
        raw += delta;
      }
    } catch (err) {
      // Provider errors can carry keys, endpoints and quota details — log them
      // server-side and return a generic message.
      logError("papers/generate:provider", err);
      throw upstreamFailure("Could not reach the AI provider. Please try again.");
    }

    let paper: GeneratedPaper;
    try {
      paper = normalizePaper(raw);
    } catch (err) {
      logError("papers/generate:parse", err);
      throw upstreamFailure("The AI returned an unusable paper. Please try again.");
    }

    return jsonOk({
      paper,
      sourceCount: sources.length,
      sourcesUsed: sources.map((s) => s.title),
    });
  },
});
