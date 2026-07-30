import { NextRequest } from "next/server";
import { generateQuizPayload } from "@/lib/quiz/generator";
import { planDifficulty, calculateDifficulty } from "@/lib/quiz/difficulty";
import { QUIZ_DEFAULTS } from "@/lib/quiz/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return new Response(JSON.stringify({ ok: false, error: "Not allowed" }), { status: 403, headers: { "Content-Type": "application/json" } });
  }

  const body = (await req.json().catch(() => ({}))) as { questionCount?: number };
  const count = typeof body.questionCount === "number" ? Math.min(Math.max(1, Math.round(body.questionCount)), QUIZ_DEFAULTS.questionCountMax) : QUIZ_DEFAULTS.questionCount;

  const dummyText = `This is a short test document about basic programming concepts. It covers variables, functions, control flow, and data structures.`;
  const base = calculateDifficulty(undefined);
  const plan = planDifficulty(base, count);

  try {
    const result = await generateQuizPayload({
      documentName: "__debug__",
      documentText: dummyText,
      options: { questionCount: count },
      plan,
      weakTopics: [],
    });
    return new Response(JSON.stringify({ ok: true, result }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ ok: false, error: message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}
