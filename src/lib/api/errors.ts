import "server-only";

/**
 * Typed API errors.
 *
 * Handlers throw ApiError; the route wrapper converts it into a response in the
 * standard `{ ok: false, error }` shape. Anything else that escapes a handler is
 * logged and reported as a generic 500, so internals never reach the client.
 */

export type ApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "invalid_input"
  | "conflict"
  | "unprocessable"
  | "rate_limited"
  | "upstream_failure"
  | "internal";

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  invalid_input: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  unprocessable: 422,
  rate_limited: 429,
  internal: 500,
  upstream_failure: 502,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  /** Extra headers to set on the response (e.g. Retry-After). */
  readonly headers?: Record<string, string>;

  constructor(
    code: ApiErrorCode,
    message: string,
    headers?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.headers = headers;
  }
}

export const unauthorized = (message = "Unauthorized") =>
  new ApiError("unauthorized", message);

/**
 * Prefer this over `forbidden` for resources the caller doesn't own, so ids
 * cannot be enumerated by comparing 403 against 404.
 */
export const notFound = (message = "Not found") =>
  new ApiError("not_found", message);

export const invalidInput = (message: string) =>
  new ApiError("invalid_input", message);

/** The request is well-formed but conflicts with current state (duplicate, version clash). */
export const conflict = (message: string) => new ApiError("conflict", message);

/**
 * Syntactically valid but semantically impossible — use when the input parsed
 * cleanly yet cannot be acted on (e.g. a PDF with no extractable text).
 */
export const unprocessable = (message: string) =>
  new ApiError("unprocessable", message);

export const forbidden = (message = "Forbidden") =>
  new ApiError("forbidden", message);

export const rateLimited = (retryAfterSeconds: number) =>
  new ApiError("rate_limited", "Too many requests. Please slow down.", {
    "Retry-After": String(retryAfterSeconds),
  });

export const upstreamFailure = (message = "Upstream service failed") =>
  new ApiError("upstream_failure", message);
