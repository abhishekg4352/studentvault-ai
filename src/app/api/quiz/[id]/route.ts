import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { DocumentManager } from "@/lib/workspace/document";
import { generateQuiz } from "@/lib/quiz/engine";
import { isFeatureEnabled } from "@/lib/features";
import type { GenerateQuizOptions, QuizPayload } from "@/lib/quiz/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function authenticate(): Promise<
  | { ok: true; supabase: ReturnType<typeof createServerClient>; userId: string }
  | { ok: false }
> {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // no-op
          }
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? { ok: true, supabase, userId: user.id } : { ok: false };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  if (!isFeatureEnabled("QUIZ")) {
    return jsonError("Quiz feature is disabled", 403);
  }

  const auth = await authenticate();
  if (!auth.ok) return jsonError("Unauthorized", 401);

  const { id } = await params;
  if (!id) return jsonError("Missing document id", 400);

  const document = await DocumentManager.shared.load(id);
  if (!document) return jsonError("Workspace not found", 404);
  if (document.userId !== auth.userId) return jsonError("Forbidden", 403);

  let body: Partial<GenerateQuizOptions> = {};
  try {
    body = (await req.json()) as Partial<GenerateQuizOptions>;
  } catch {
    body = {};
  }

  try {
    const data: QuizPayload = await generateQuiz(id, {
      regenerate: body.regenerate === true,
      questionCount:
        typeof body.questionCount === "number" ? body.questionCount : undefined,
      weakTopicBoost: body.weakTopicBoost !== false,
    });
    return new Response(JSON.stringify({ ok: true, data }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate quiz";
    return jsonError(message, 502);
  }
}
