import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listSessions, createSession, type SessionInput } from "@/lib/workspace/sessions";
import { jsonError, jsonOk } from "@/lib/response";
import type { Json } from "@/lib/supabase/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const sessions = await listSessions(user.id);
  return jsonOk({ sessions });
}

export async function POST(req: NextRequest): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const body = (await req.json().catch(() => ({}))) as Partial<SessionInput>;

  const session = await createSession(user.id, {
    title: typeof body.title === "string" ? body.title : undefined,
    documentIds: Array.isArray(body.documentIds)
      ? body.documentIds.filter((d): d is string => typeof d === "string")
      : undefined,
    activeDocumentId:
      typeof body.activeDocumentId === "string" ? body.activeDocumentId : undefined,
    settings: body.settings as Json | undefined,
  });

  if (!session) return jsonError("Failed to create session", 500);
  return jsonOk({ session });
}
