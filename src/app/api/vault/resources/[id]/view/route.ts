import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/response";
import { recordView, markOpened } from "@/lib/library/activity";
import { logError } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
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

    // Verify the resource is accessible (own or shared).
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

    await Promise.all([recordView(user.id, id), markOpened(user.id, id)]);

    return jsonOk({ ok: true });
  } catch (err) {
    logError("Vault.View", err);
    return jsonError("Internal server error", 500);
  }
}
