import "server-only";

import type { NextRequest } from "next/server";
import type { z } from "zod";

import {
  resolveProductLimits,
  type ProductLimits,
} from "@/config/product-limits";
import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";
import { jsonError } from "@/lib/response";

import { ApiError, invalidInput, rateLimited, unauthorized } from "./errors";
import { checkRateLimit, type RateLimitRule } from "./rate-limit";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export interface RouteContext<TBody, TParams> {
  req: NextRequest;
  /** Authenticated client — RLS applies. Never a service-role client. */
  supabase: SupabaseClient;
  userId: string;
  body: TBody;
  params: TParams;
  /**
   * Product limits resolved for this caller.
   *
   * Use these in handlers rather than importing PRODUCT_LIMITS: they come from
   * `resolveProductLimits`, which is the seam a policy engine will plug into
   * (organization → subscription → user → feature). Depending on this means
   * handlers need no changes when limits stop being static.
   */
  limits: ProductLimits;
}

export interface RouteConfig<TBody, TParams> {
  /**
   * Validates the JSON body. Omit for routes that take no body.
   *
   * The explicit `unknown` input type pins inference to the schema's *output*,
   * so `.default()` and `.transform()` fields stay required in the handler
   * rather than leaking their optional input type.
   */
  body?: z.ZodType<TBody, z.ZodTypeDef, unknown>;
  /** Validates dynamic route segments, e.g. `[id]`. */
  params?: z.ZodType<TParams, z.ZodTypeDef, unknown>;
  /** Omit to apply RATE_LIMITS.standard. Pass `null` to opt out entirely. */
  rateLimit?: RateLimitRule | null;
  handler: (ctx: RouteContext<TBody, TParams>) => Promise<Response> | Response;
}

/** Next.js 15 passes dynamic segments as a promise. */
type SegmentData = { params: Promise<Record<string, string>> };

/**
 * Wraps a route handler with authentication, rate limiting, input validation
 * and error handling.
 *
 * Every wrapped route authenticates — there is no `auth: false` option, so a
 * route cannot silently ship unauthenticated. Genuinely public routes simply
 * don't use this wrapper, which makes them obvious in review.
 *
 * Authentication is not authorization: a handler that loads a resource by id
 * must still assert ownership. See `assertOwner` in ./ownership.
 *
 *     export const POST = createRoute({
 *       body: z.object({ content: z.string().min(1) }),
 *       params: z.object({ id: z.string().uuid() }),
 *       rateLimit: RATE_LIMITS.ai,
 *       handler: async ({ supabase, userId, body, params }) => { ... },
 *     });
 */
export function createRoute<TBody = undefined, TParams = undefined>(
  config: RouteConfig<TBody, TParams>
) {
  return async function handle(
    req: NextRequest,
    segmentData?: SegmentData
  ): Promise<Response> {
    try {
      // --- authenticate -------------------------------------------------
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw unauthorized();

      // --- rate limit ---------------------------------------------------
      if (config.rateLimit !== null) {
        const rule = config.rateLimit ?? { limit: 120, windowSeconds: 60 };
        const key = `${user.id}:${req.nextUrl.pathname}`;
        const result = await checkRateLimit(key, rule);
        if (!result.allowed) throw rateLimited(result.retryAfter);
      }

      // --- validate params ----------------------------------------------
      let params = undefined as TParams;
      if (config.params) {
        const raw = segmentData ? await segmentData.params : {};
        const parsed = config.params.safeParse(raw);
        if (!parsed.success) {
          throw invalidInput(formatIssues(parsed.error));
        }
        params = parsed.data;
      }

      // --- validate body ------------------------------------------------
      let body = undefined as TBody;
      if (config.body) {
        let raw: unknown;
        try {
          raw = await req.json();
        } catch {
          throw invalidInput("Request body must be valid JSON");
        }
        const parsed = config.body.safeParse(raw);
        if (!parsed.success) {
          throw invalidInput(formatIssues(parsed.error));
        }
        body = parsed.data;
      }

      const limits = await resolveProductLimits({ userId: user.id });

      return await config.handler({
        req,
        supabase,
        userId: user.id,
        body,
        params,
        limits,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        // Client errors are expected traffic; only log genuine faults.
        if (err.status >= 500) logError(req.nextUrl.pathname, err);
        // err.headers carries Retry-After on 429 — pass it through the init
        // object, not positionally, or the header is silently dropped.
        return jsonError(err.message, err.status, { headers: err.headers });
      }

      // Never let an unexpected error's details reach the client.
      logError(req.nextUrl.pathname, err);
      return jsonError("Something went wrong", 500);
    }
  };
}

function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.join(".");
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join("; ");
}
