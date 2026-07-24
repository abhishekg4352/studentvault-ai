import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

import { DocumentManager } from "@/lib/workspace/document";
import {
  generateFlashcards,
  generateNotes,
  generateQuestions,
  generateSummary,
} from "@/lib/workspace/ai";
import type { User } from "@supabase/supabase-js";
import { jsonError, jsonOk } from "@/lib/response";
import type {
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

async function getAuthedUser(): Promise<{ ok: true; user: User } | { ok: false }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false };
  return { ok: true, user };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;

  if (!id) {
    return jsonError("Missing workspace id", 400);
  }

  const auth = await getAuthedUser();
  if (!auth.ok) {
    return jsonError("Unauthorized", 401);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = parseRequest(rawBody);
  if (!parsed) {
    return jsonError(
      "Invalid request. Body must be { action: 'summary' | 'notes' | 'questions' | 'flashcards', regenerate?: boolean }",
      400
    );
  }

  const document = await DocumentManager.shared.load(id);
  if (!document) {
    return jsonError("Workspace not found or access denied", 404);
  }
  if (document.userId !== auth.user.id) {
    return jsonError("Forbidden", 403);
  }

  try {
    let payload: SummaryResult | NotesResult | QuestionsResult | FlashcardsResult;

    switch (parsed.action) {
      case "summary":
        payload = await generateSummary(document, { regenerate: parsed.regenerate });
        break;
      case "notes":
        payload = await generateNotes(document, { regenerate: parsed.regenerate });
        break;
      case "questions":
        payload = await generateQuestions(document, { regenerate: parsed.regenerate });
        break;
      case "flashcards":
        payload = await generateFlashcards(document, { regenerate: parsed.regenerate });
        break;
    }

    return jsonOk(payload);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate AI output";
    return jsonError(message, 502);
  }
}
