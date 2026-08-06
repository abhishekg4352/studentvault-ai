import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/response";
import { analyzeResource } from "@/lib/library/analyze";
import { logError } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return jsonError("Unauthorized", 401);

    const { id } = await context.params;
    if (!id) return jsonError("Resource id is required");

    const result = await analyzeResource(user.id, id);

    if (!result.ok) {
      return jsonError(result.error ?? "Analysis failed", 422);
    }
    return jsonOk({ status: result.status ?? "done" });
  } catch (err) {
    logError("Vault.Analyze", err);
    return jsonError("Internal server error", 500);
  }
}
