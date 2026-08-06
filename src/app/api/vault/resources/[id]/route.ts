import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/response";
import { updateResource, deleteResource } from "@/lib/library/resources";
import { logError } from "@/lib/logger";
import type { ShareScope } from "@/lib/library/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SHARE_SCOPES: ShareScope[] = ["private", "friends", "public", "class", "university"];

interface PatchBody {
  title?: unknown;
  description?: unknown;
  shareScope?: unknown;
  difficulty?: unknown;
  isPinned?: unknown;
  isArchived?: unknown;
  isCompleted?: unknown;
  language?: unknown;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return jsonError("Unauthorized", 401);

    const { id } = await params;

    // Ownership check.
    const { data: owned } = await supabase
      .from("resources")
      .select("owner_id")
      .eq("id", id)
      .maybeSingle<{ owner_id: string }>();
    if (!owned) return jsonError("Resource not found", 404);
    if (owned.owner_id !== user.id) return jsonError("Forbidden", 403);

    let body: PatchBody;
    try {
      body = (await req.json()) as PatchBody;
    } catch {
      return jsonError("Invalid JSON body");
    }

    const ok = await updateResource(user.id, id, {
      title: typeof body.title === "string" ? body.title.trim() : undefined,
      description:
        typeof body.description === "string" ? body.description.trim() : undefined,
      shareScope:
        typeof body.shareScope === "string" &&
        SHARE_SCOPES.includes(body.shareScope as ShareScope)
          ? (body.shareScope as ShareScope)
          : undefined,
      difficulty:
        typeof body.difficulty === "string" ? body.difficulty : undefined,
      isPinned: typeof body.isPinned === "boolean" ? body.isPinned : undefined,
      isArchived:
        typeof body.isArchived === "boolean" ? body.isArchived : undefined,
      isCompleted:
        typeof body.isCompleted === "boolean" ? body.isCompleted : undefined,
      language: typeof body.language === "string" ? body.language : undefined,
    });

    if (!ok) return jsonError("Failed to update resource", 500);
    return jsonOk({ updated: true });
  } catch (err) {
    logError("Vault.Patch", err);
    return jsonError("Internal server error", 500);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return jsonError("Unauthorized", 401);

    const { id } = await params;

    const { data: owned } = await supabase
      .from("resources")
      .select("owner_id")
      .eq("id", id)
      .maybeSingle<{ owner_id: string }>();
    if (!owned) return jsonError("Resource not found", 404);
    if (owned.owner_id !== user.id) return jsonError("Forbidden", 403);

    const ok = await deleteResource(user.id, id);
    if (!ok) return jsonError("Failed to delete resource", 500);
    return jsonOk({ deleted: true });
  } catch (err) {
    logError("Vault.Delete", err);
    return jsonError("Internal server error", 500);
  }
}
