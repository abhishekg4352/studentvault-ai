import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { downloadPaperFromStorage } from "@/lib/pdf/papers-storage";
import { extractTextFromPdf } from "@/lib/pdf/extract";
import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { coerceStringArray } from "@/lib/utils";
import {
  buildPaperGenerateUserPrompt,
  PAPER_GENERATE_SYSTEM_PROMPT,
  type PaperGenerateMode,
  type PaperQuestionFormat,
  type PaperSource,
} from "@/lib/ai/prompts/papers";
import type { PreviousPaper } from "@/lib/supabase/types";
import type { GeneratedPaper, GeneratedQuestion } from "@/types/papers";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PAPERS = 5;
const MAX_SOURCE_CHARS = 26000;

const MODES: PaperGenerateMode[] = ["test", "exam"];
const FORMATS: PaperQuestionFormat[] = ["mcq", "mixed", "short"];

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

export async function POST(req: NextRequest): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  let body: {
    subject?: unknown;
    mode?: unknown;
    questionCount?: unknown;
    format?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return jsonError("Invalid JSON body");
  }

  const subject =
    typeof body.subject === "string" ? body.subject.trim().slice(0, 120) : "";
  const mode: PaperGenerateMode =
    typeof body.mode === "string" &&
    (MODES as string[]).includes(body.mode)
      ? (body.mode as PaperGenerateMode)
      : "test";
  const format: PaperQuestionFormat =
    typeof body.format === "string" &&
    (FORMATS as string[]).includes(body.format)
      ? (body.format as PaperQuestionFormat)
      : "mixed";
  const questionCount =
    typeof body.questionCount === "number" &&
    Number.isInteger(body.questionCount)
      ? Math.min(40, Math.max(3, body.questionCount))
      : mode === "exam"
        ? 20
        : 10;

  if (!subject) return jsonError("subject is required");

  // Load the user's own papers for this subject only (private folders).
  const { data: papers } = (await supabase
    .from("previous_papers")
    .select("*")
    .eq("owner_id", user.id)
    .eq("subject", subject)
    .order("created_at", { ascending: false })
    .limit(MAX_PAPERS)) as { data: PreviousPaper[] | null; error: unknown };

  if (!papers || papers.length === 0) {
    return jsonError(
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
    return jsonError(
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
      { system: PAPER_GENERATE_SYSTEM_PROMPT, temperature: mode === "exam" ? 0.5 : 0.3, format: "json" }
    )) {
      raw += delta;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to call AI provider";
    return jsonError(msg, 502);
  }

  let paper: GeneratedPaper;
  try {
    paper = normalizePaper(raw);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to parse AI response";
    return jsonError(msg, 502);
  }

  return jsonOk({
    paper,
    sourceCount: sources.length,
    sourcesUsed: sources.map((s) => s.title),
  });
}
