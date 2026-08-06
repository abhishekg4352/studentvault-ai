import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/response";
import { updateReadingProgress } from "@/lib/library/activity";
import { logError } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Body {
  pagesRead?: unknown;
  timeSpentSeconds?: unknown;
  completionPercentage?: unknown;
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

    // Access check (own or shared).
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

    let body: Body;
    try {
      body = (await req.json()) as Body;
    } catch {
      return jsonError("Invalid JSON body");
    }

    const pagesRead =
      typeof body.pagesRead === "number" && Number.isFinite(body.pagesRead)
        ? Math.max(0, Math.round(body.pagesRead))
        : undefined;
    const timeSpent =
      typeof body.timeSpentSeconds === "number" && Number.isFinite(body.timeSpentSeconds)
        ? Math.max(0, Math.round(body.timeSpentSeconds))
        : undefined;
    let completion: number | undefined;
    if (typeof body.completionPercentage === "number" && Number.isFinite(body.completionPercentage)) {
      completion = Math.min(100, Math.max(0, Math.round(body.completionPercentage * 100) / 100));
    }

    const ok = await updateReadingProgress(user.id, id, {
      pagesRead,
      timeSpentSeconds: timeSpent,
      completionPercentage: completion,
    });
    if (!ok) return jsonError("Failed to save progress", 500);

    return jsonOk({ saved: true, completionPercentage: completion ?? null });
  } catch (err) {
    logError("Vault.Progress", err);
    return jsonError("Internal server error", 500);
  }
}
