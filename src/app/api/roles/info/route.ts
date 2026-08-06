import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { coerceStringArray } from "@/lib/utils";
import {
  ROLE_INFO_SYSTEM_PROMPT,
  buildRoleInfoUserPrompt,
} from "@/lib/ai/prompts/roles";
import type { RoleInfo } from "@/types/roles";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Small in-memory cache to avoid repeat AI calls for the same role.
const cache = new Map<string, { at: number; info: RoleInfo }>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_CACHE_ENTRIES = 200;

function normalizeRoleInfo(raw: string): RoleInfo {
  const obj = parseJsonObjectFromModel(raw);
  const info: RoleInfo = {
    summary: typeof obj.summary === "string" ? obj.summary.trim().slice(0, 500) : "",
    salary: typeof obj.salary === "string" ? obj.salary.trim().slice(0, 140) : "",
    demand: typeof obj.demand === "string" ? obj.demand.trim().slice(0, 200) : "",
    skills: coerceStringArray(obj.skills).slice(0, 6),
    trends: coerceStringArray(obj.trends).slice(0, 3),
  };

  if (!info.summary && info.skills.length === 0) {
    throw new Error("AI returned no usable role data");
  }

  return info;
}

export async function POST(req: NextRequest): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  let body: { role?: unknown; stage?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return jsonError("Invalid JSON body");
  }

  const role = typeof body.role === "string" ? body.role.trim().slice(0, 80) : "";
  const stage = typeof body.stage === "string" ? body.stage.trim().slice(0, 40) : "";
  if (!role) return jsonError("role is required");

  const cacheKey = `${role}|${stage}`.toLowerCase();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return jsonOk({ info: hit.info, cached: true });
  }

  let raw = "";
  try {
    const provider = await getProvider();
    const userPrompt = buildRoleInfoUserPrompt({ role, stage });
    for await (const delta of provider.chat(
      [{ role: "user", content: userPrompt }],
      { system: ROLE_INFO_SYSTEM_PROMPT, temperature: 0.4, format: "json" }
    )) {
      raw += delta;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to call AI provider";
    return jsonError(msg, 502);
  }

  let info: RoleInfo;
  try {
    info = normalizeRoleInfo(raw);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to parse AI response";
    return jsonError(msg, 502);
  }

  cache.set(cacheKey, { at: Date.now(), info });
  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }

  return jsonOk({ info, cached: false });
}
