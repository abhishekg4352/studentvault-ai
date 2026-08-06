import "server-only";

/**
 * API foundation.
 *
 * Every authenticated route should be built with `createRoute`, which applies
 * authentication, rate limiting, input validation and error handling in one
 * place so none of them can be forgotten per-route.
 *
 * See docs/API.md for conventions.
 */

export { createRoute, type RouteContext, type RouteConfig } from "./route";
export { assertOwner, assertDocumentOwner } from "./ownership";
export {
  ApiError,
  conflict,
  forbidden,
  invalidInput,
  notFound,
  rateLimited,
  unauthorized,
  unprocessable,
  upstreamFailure,
  type ApiErrorCode,
} from "./errors";
export {
  checkRateLimit,
  setRateLimitStore,
  RATE_LIMITS,
  type RateLimitRule,
  type RateLimitResult,
  type RateLimitStore,
} from "./rate-limit";
