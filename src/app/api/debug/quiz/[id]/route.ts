import { NextRequest } from "next/server";

import { DocumentManager } from "@/lib/workspace/document";
import { generateQuizPayload } from "@/lib/quiz/generator";
import { calculateDifficulty, planDifficulty } from "@/lib/quiz/difficulty";
import { QUIZ_DEFAULTS } from "@/lib/quiz/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (process.env.NODE_ENV === "production") {
    return new Response(JSON.stringify({ ok: false, error: "Not allowed" }), { status: 403, headers: { "Content-Type": "application/json" } });
  }

  const { id } = await params;
  if (!id) return new Response(JSON.stringify({ ok: false, error: "Missing id" }), { status: 400, headers: { "Content-Type": "application/json" } });

  const document = await DocumentManager.shared.load(id);
  if (!document) return new Response(JSON.stringify({ ok: false, error: "Document not found" }), { status: 404, headers: { "Content-Type": "application/json" } });

  const body = (await req.json().catch(() => ({}))) as { questionCount?: number };
  const count = typeof body.questionCount === "number" ? Math.min(Math.max(1, Math.round(body.questionCount)), QUIZ_DEFAULTS.questionCountMax) : QUIZ_DEFAULTS.questionCount;

  const baseLevel = calculateDifficulty(undefined);
  const plan = planDifficulty(baseLevel, count);

  try {
    const { questions } = await generateQuizPayload({
      documentName: document.name,
      documentText: document.extractedText,
      options: { questionCount: count },
      plan,
      weakTopics: [],
    });
    return new Response(JSON.stringify({ ok: true, questions }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ ok: false, error: message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}
