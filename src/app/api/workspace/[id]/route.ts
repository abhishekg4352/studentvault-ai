import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { DocumentManager } from "@/lib/workspace/document";
import {
  generateFlashcards,
  generateNotes,
  generateQuestions,
  generateSummary,
} from "@/lib/workspace/ai";
import type { User } from "@supabase/supabase-js";
import type {
  AiOutputActionError,
  AiOutputActionResponse,
  FlashcardsResult,
  NotesResult,
  QuestionsResult,
  SummaryResult,
  WorkspaceAction,
} from "@/types/workspace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ParsedRequest {
  action: WorkspaceAction;
  regenerate: boolean;
}

function jsonErrorResponse(message: string, status: number): Response {
  const body: AiOutputActionError = { ok: false, error: message };
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function isWorkspaceAction(value: unknown): value is WorkspaceAction {
  return (
    value === "summary" ||
    value === "notes" ||
    value === "questions" ||
    value === "flashcards"
  );
}

function parseRequest(raw: unknown): ParsedRequest | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!isWorkspaceAction(obj.action)) return null;
  const regenerate = obj.regenerate === true;
  return { action: obj.action, regenerate };
}

async function getAuthedUser(): Promise<{ ok: true; supabase: ReturnType<typeof createServerClient>; user: User } | { ok: false }> {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: { httpOnly?: boolean; maxAge?: number; path?: string; sameSite?: "lax" | "strict" | "none"; secure?: boolean } }[]) {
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

  if (!user) return { ok: false };
  return { ok: true, supabase, user };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;

  if (!id) {
    return jsonErrorResponse("Missing workspace id", 400);
  }

  const auth = await getAuthedUser();
  if (!auth.ok) {
    return jsonErrorResponse("Unauthorized", 401);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonErrorResponse("Invalid JSON body", 400);
  }

  const parsed = parseRequest(rawBody);
  if (!parsed) {
    return jsonErrorResponse(
      "Invalid request. Body must be { action: 'summary' | 'notes' | 'questions' | 'flashcards', regenerate?: boolean }",
      400
    );
  }

  const document = await DocumentManager.shared.load(id);
  if (!document) {
    return jsonErrorResponse("Workspace not found or access denied", 404);
  }
  if (document.userId !== auth.user.id) {
    return jsonErrorResponse("Forbidden", 403);
  }

  try {
    let payload: SummaryResult | NotesResult | QuestionsResult | FlashcardsResult;

    switch (parsed.action) {
      case "summary":
        payload = await generateSummary(document);
        break;
      case "notes":
        payload = await generateNotes(document);
        break;
      case "questions":
        payload = await generateQuestions(document);
        break;
      case "flashcards":
        payload = await generateFlashcards(document);
        break;
    }

    const responseBody: AiOutputActionResponse<typeof payload> = {
      ok: true,
      data: payload,
    };

    return new Response(JSON.stringify(responseBody), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate AI output";
    return jsonErrorResponse(message, 502);
  }
}
