import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { coerceStringArray } from "@/lib/utils";
import {
  ROLE_INFO_SYSTEM_PROMPT,
  buildRoleInfoUserPrompt,
} from "@/lib/ai/prompts/roles";
import type { RoleInfo } from "@/types/roles";
import { logError } from "@/lib/logger";
import { jsonOk } from "@/lib/response";

const bodySchema = z.object({
  role: z.string().trim().min(1, "role is required").max(80),
  stage: z.string().trim().max(40).default(""),
});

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

/**
 * POST /api/roles/info — AI-generated career role information.
 *
 * Cached in process, so the cache is per-instance: a hit avoids the model call
 * on that instance only. Good enough for a lookup keyed on a small set of
 * roles, and the AI rate limit bounds the miss path.
 */
export const POST = createRoute({
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ body }) => {
    const { role, stage } = body;

    const cacheKey = `${role}|${stage}`.toLowerCase();
    const hit = cache.get(cacheKey);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
      return jsonOk({ info: hit.info, cached: true }, { meta: { cached: true } });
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
      logError("roles/info:provider", err);
      throw upstreamFailure("Could not reach the AI provider. Please try again.");
    }

    let info: RoleInfo;
    try {
      info = normalizeRoleInfo(raw);
    } catch (err) {
      logError("roles/info:parse", err);
      throw upstreamFailure("The AI returned unusable role data. Please try again.");
    }

    cache.set(cacheKey, { at: Date.now(), info });
    if (cache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }

    return jsonOk({ info, cached: false }, { meta: { cached: false } });
  },
});
