/**
 * The API response envelope.
 *
 * Every route speaks this shape:
 *
 *   { ok: true,  data: T,       meta?: {...} }   — success
 *   { ok: false, error: string, meta?: {...} }   — failure
 *
 * `data` and `error` are mutually exclusive; `ok` is the discriminant, so a
 * client can narrow on it without inspecting anything else. `meta` carries
 * out-of-band information (pagination, cache hits, provider used) that is not
 * part of the payload itself.
 *
 * Also provides helpers for SSE streaming (chat routes).
 */

import type { ChatChunk } from "@/types/chat";

/** Out-of-band context. Never put payload data here. */
export interface ResponseMeta {
  /** Total rows available, for paginated collections. */
  total?: number;
  /** True when the payload came from a cache rather than being regenerated. */
  cached?: boolean;
  /** Which AI provider served the request, for debugging and cost attribution. */
  provider?: string;
  [key: string]: unknown;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  meta?: ResponseMeta;
}

export interface ApiFailure {
  ok: false;
  error: string;
  meta?: ResponseMeta;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

interface JsonInit {
  status?: number;
  meta?: ResponseMeta;
  headers?: Record<string, string>;
}

function json(body: unknown, status: number, headers?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

/**
 * Success response.
 *
 * `status` defaults to 200; pass 201 for creation.
 */
export function jsonOk<T>(data: T, init: JsonInit = {}): Response {
  const body: ApiSuccess<T> = { ok: true, data };
  if (init.meta) body.meta = init.meta;
  return json(body, init.status ?? 200, init.headers);
}

/**
 * Error response.
 *
 * The message is shown to users, so it must never contain stack traces,
 * provider errors, SQL, or internal identifiers. Log those instead.
 */
export function jsonError(
  message: string,
  status: number = 400,
  init: Omit<JsonInit, "status"> = {}
): Response {
  const body: ApiFailure = { ok: false, error: message };
  if (init.meta) body.meta = init.meta;
  return json(body, status, init.headers);
}

// ---------------------------------------------------------------------------
// SSE streaming helpers (used by chat routes)
// ---------------------------------------------------------------------------

/** Encode a single SSE chunk. */
export function sseEncode(chunk: ChatChunk): string {
  return `data: ${JSON.stringify(chunk)}\n\n`;
}

/**
 * Headers every SSE response needs.
 *
 * `X-Accel-Buffering: no` is required — without it proxies buffer the whole
 * response and defeat streaming entirely.
 */
export const SSE_HEADERS: Record<string, string> = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};
