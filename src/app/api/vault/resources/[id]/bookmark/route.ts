import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/response";
import { setBookmark } from "@/lib/library/activity";
import { logError } from "@/lib/logger";
import type { BookmarkKind } from "@/lib/library/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS: BookmarkKind[] = ["bookmark", "favorite", "pin", "complete", "archive"];

interface Body {
  kind?: unknown;
  active?: unknown;
}

export async function POST(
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

    let body: Body;
    try {
      body = (await req.json()) as Body;
    } catch {
      return jsonError("Invalid JSON body");
    }

    if (typeof body.kind !== "string" || !KINDS.includes(body.kind as BookmarkKind)) {
      return jsonError("Invalid bookmark kind");
    }
    const active = body.active === true;

    // Verify access (must own or have shared access to bookmark).
    const { data: resource } = await supabase
      .from("resources")
      .select("owner_id, share_scope")
      .eq("id", id)
      .maybeSingle<{ owner_id: string; share_scope: string }>();
    if (!resource) return jsonError("Resource not found", 404);
    const accessible =
      resource.owner_id === user.id ||
      ["public", "class", "university", "friends"].includes(resource.share_scope);
    if (!accessible) return jsonError("Forbidden", 403);

    const ok = await setBookmark(user.id, id, body.kind as BookmarkKind, active);
    if (!ok) return jsonError("Failed to update bookmark", 500);

    return jsonOk({ kind: body.kind, active });
  } catch (err) {
    logError("Vault.Bookmark", err);
    return jsonError("Internal server error", 500);
  }
}
