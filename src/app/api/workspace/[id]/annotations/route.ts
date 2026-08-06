import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  listAnnotations,
  createAnnotation,
  type AnnotationInput,
} from "@/lib/workspace/annotations";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const annotations = await listAnnotations(user.id, id);
  return jsonOk({ annotations });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Partial<AnnotationInput>;

  if (typeof body.startOffset !== "number" || typeof body.endOffset !== "number") {
    return jsonError("startOffset and endOffset are required");
  }
  if (body.endOffset <= body.startOffset) {
    return jsonError("endOffset must be greater than startOffset");
  }

  const annotation = await createAnnotation(user.id, id, {
    kind: body.kind ?? "highlight",
    startOffset: body.startOffset,
    endOffset: body.endOffset,
    selectedText: typeof body.selectedText === "string" ? body.selectedText : null,
    note: typeof body.note === "string" ? body.note : null,
    color: typeof body.color === "string" ? body.color : null,
  });

  if (!annotation) return jsonError("Failed to save annotation", 500);
  return jsonOk({ annotation });
}
