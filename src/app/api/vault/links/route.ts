import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/response";
import { createLinkResource } from "@/lib/library/resources";
import { logError } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return jsonError("Unauthorized", 401);

    let body: { url?: unknown; title?: unknown; description?: unknown };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonError("Invalid JSON body");
    }

    const url = typeof body.url === "string" ? body.url.trim() : "";
    if (!url) return jsonError("url is required");

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return jsonError("Invalid URL");
    }
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return jsonError("Only http/https URLs are supported");
    }

    const title =
      typeof body.title === "string" && body.title.trim()
        ? body.title.trim()
        : null;
    const description =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim()
        : null;

    const resource = await createLinkResource({
      ownerId: user.id,
      url: parsed.toString(),
      title,
      description,
    });

    if (!resource) return jsonError("Failed to create resource", 500);

    return jsonOk({ resourceId: resource.id, aiStatus: resource.ai_status });
  } catch (err) {
    logError("Vault.Links", err);
    return jsonError("Internal server error", 500);
  }
}
