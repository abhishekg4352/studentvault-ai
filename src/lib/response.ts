/**
 * Shared response helpers for consistent API response format.
 *
 * Standardises JSON error/success responses so every route speaks the same format:
 *   { ok: true, data: T }           — success
 *   { ok: false, error: string }    — error
 *
 * Also provides helpers for SSE streaming (chat routes).
 */

import type { ChatChunk } from "@/types/chat";

// ---------------------------------------------------------------------------
// JSON responses
// ---------------------------------------------------------------------------

/**
 * Create a JSON error response with the standard format.
 */
export function jsonError(message: string, status: number = 400): Response {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Create a JSON success response with the standard format.
 */
export function jsonOk<T>(data: T, status: number = 200): Response {
  return new Response(JSON.stringify({ ok: true, data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// ---------------------------------------------------------------------------
// SSE streaming helpers (used by chat routes)
// ---------------------------------------------------------------------------

/**
 * Encode a single SSE chunk.
 */
export function sseEncode(chunk: ChatChunk): string {
  return `data: ${JSON.stringify(chunk)}\n\n`;
}
