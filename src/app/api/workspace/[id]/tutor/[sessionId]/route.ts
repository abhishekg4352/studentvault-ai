import { NextRequest } from "next/server";

import { ACTIVE_TUTOR_MODES, type TutorModeId } from "@/lib/tutor/constants";
import {
  deleteSession,
  getSession,
  patchSession,
} from "@/lib/tutor/engine";
import { getTutorUserId } from "@/lib/tutor/route-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function isTutorMode(value: unknown): value is TutorModeId {
  return (
    typeof value === "string" &&
    (ACTIVE_TUTOR_MODES as readonly string[]).includes(value)
  );
}

interface TutorRouteParams {
  id: string;
  sessionId: string;
}

/** GET /api/workspace/[id]/tutor/[sessionId] — load a session */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<TutorRouteParams> }
): Promise<Response> {
  const { sessionId } = await params;
  if (!sessionId) return jsonError("Missing session id", 400);

  const userId = await getTutorUserId();
  if (!userId) return jsonError("Unauthorized", 401);

  const session = await getSession(sessionId);
  if (!session) return jsonError("Session not found", 404);

  return new Response(JSON.stringify({ ok: true, session }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

/** PATCH /api/workspace/[id]/tutor/[sessionId] — update title, mode, or resolve a misconception */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<TutorRouteParams> }
): Promise<Response> {
  const { sessionId } = await params;
  if (!sessionId) return jsonError("Missing session id", 400);

  const userId = await getTutorUserId();
  if (!userId) return jsonError("Unauthorized", 401);

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const body = (rawBody ?? {}) as Record<string, unknown>;

  const patch: {
    title?: string;
    mode?: TutorModeId;
    resolveMisconceptionId?: string;
  } = {};

  if (body.title !== undefined) {
    if (typeof body.title !== "string") {
      return jsonError("title must be a string", 400);
    }
    patch.title = body.title;
  }

  if (body.mode !== undefined) {
    if (!isTutorMode(body.mode)) {
      return jsonError("Invalid tutor mode", 400);
    }
    patch.mode = body.mode;
  }

  if (body.resolveMisconceptionId !== undefined) {
    if (typeof body.resolveMisconceptionId !== "string") {
      return jsonError("resolveMisconceptionId must be a string", 400);
    }
    patch.resolveMisconceptionId = body.resolveMisconceptionId;
  }

  const session = await patchSession(sessionId, patch);
  if (!session) return jsonError("Session not found", 404);

  return new Response(JSON.stringify({ ok: true, session }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

/** DELETE /api/workspace/[id]/tutor/[sessionId] — delete a session */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<TutorRouteParams> }
): Promise<Response> {
  const { sessionId } = await params;
  if (!sessionId) return jsonError("Missing session id", 400);

  const userId = await getTutorUserId();
  if (!userId) return jsonError("Unauthorized", 401);

  const ok = await deleteSession(sessionId);
  if (!ok) return jsonError("Session not found", 404);

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
