import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { DocumentManager } from "@/lib/workspace/document";
import type { QuizAttempt, QuizPayload, QuizResult } from "@/lib/quiz/types";
import { scoreAttempt } from "@/lib/quiz/scoring";
import { isFeatureEnabled } from "@/lib/features";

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

  try {
    const body = await req.json();
    const { attempt, payload } = body as { attempt: QuizAttempt; payload: QuizPayload };

    if (!attempt || !payload) {
      return jsonError("Missing attempt or payload data", 400);
    }

    const result: QuizResult = scoreAttempt(payload, attempt);

    // Save to workspace_outputs with graceful fallback
    const { error: saveError } = await auth.supabase.from("workspace_outputs").upsert(
      {
        document_id: id,
        user_id: auth.userId,
        action: "quiz_results",
        content: {
          data: result,
          attempt,
          completedAt: attempt.completedAt,
        } as never,
        provider: process.env.AI_PROVIDER ?? "ollama",
        model: process.env.OLLAMA_MODEL ?? "llama3.1:8b",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "document_id,action" }
    );

    if (saveError) {
      console.error("[Quiz Results] Failed to save to workspace_outputs:", saveError);
    }

    return new Response(JSON.stringify({ ok: true, data: result }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process quiz results";
    console.error("[Quiz Results] Error processing request:", err);
    return jsonError(message, 502);
  }
}
