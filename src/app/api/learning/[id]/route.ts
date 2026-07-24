import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

import { DocumentManager } from "@/lib/workspace/document";
import { buildLearningHub } from "@/lib/learning/engine";
import { jsonError, jsonOk } from "@/lib/response";
import type { LearningHubResult } from "@/lib/learning/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface RequestBody {
  regenerate?: boolean;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;
  if (!id) return jsonError("Missing document id", 400);

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  let body: RequestBody = {};
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    body = {};
  }

  const document = await DocumentManager.shared.load(id);
  if (!document) return jsonError("Document not found", 404);
  if (document.userId !== user.id) return jsonError("Forbidden", 403);

  try {
    const data: LearningHubResult = await buildLearningHub({
      document,
      options: { regenerate: body.regenerate === true },
    });

    return jsonOk(data);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to build learning hub";
    return jsonError(message, 502);
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;
  if (!id) return jsonError("Missing document id", 400);

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const document = await DocumentManager.shared.load(id);
  if (!document) return jsonError("Document not found", 404);
  if (document.userId !== user.id) return jsonError("Forbidden", 403);

  const { getCachedLearningHub } = await import("@/lib/learning/engine");
  const cached = await getCachedLearningHub(document);
  if (!cached) return jsonError("Learning Hub not generated yet", 404);    return jsonOk(cached);
}
