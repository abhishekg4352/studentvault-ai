/**
 * Shared result types used across the project for API responses and action results.
 *
 * Standardises the common `{ ok: true, data: T } | { ok: false, error: string }`
 * discriminated union pattern that appears in dozens of places.
 *
 * Import these instead of redefining inline types with the same shape.
 */

/**
 * Successful result — carry data of type T.
 */
export interface OkResult<T> {
  ok: true;
  data: T;
}

/**
 * Failed result — carry an error message.
 */
export interface ErrorResult {
  ok: false;
  error: string;
}

/**
 * Discriminated union: either OkResult<T> or ErrorResult.
 */
export type Result<T> = OkResult<T> | ErrorResult;

/**
 * Helper to build an OkResult.
 */
export function ok<T>(data: T): OkResult<T> {
  return { ok: true, data };
}

/**
 * Helper to build an ErrorResult.
 */
export function err(message: string): ErrorResult {
  return { ok: false, error: message };
}
