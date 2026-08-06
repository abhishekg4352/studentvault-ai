import "server-only";

/**
 * Rate limiting.
 *
 * The product calls paid AI providers from several routes, so an unmetered
 * endpoint is a direct financial exposure, not just an abuse concern.
 *
 * IMPORTANT — the default store is in-memory and therefore **per instance**.
 * On serverless (Vercel) each lambda has its own counters, so the effective
 * limit is roughly `limit × instances`. That is a large improvement over no
 * limit at all, but it is not a hard ceiling.
 *
 * For a real ceiling, implement `RateLimitStore` against a shared backend
 * (Upstash Redis, or a Postgres table) and pass it to `setRateLimitStore`.
 * No calling code needs to change.
 */

export interface RateLimitRule {
  /** Maximum requests allowed inside the window. */
  limit: number;
  /** Window length in seconds. */
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the window resets. */
  retryAfter: number;
}

export interface RateLimitStore {
  hit(key: string, rule: RateLimitRule): Promise<RateLimitResult>;
}

interface Counter {
  count: number;
  /** Epoch ms at which this window expires. */
  resetAt: number;
}

/**
 * Fixed-window counter held in process memory.
 *
 * Fixed windows allow a burst across a window boundary (up to 2×limit); that is
 * an acceptable trade for the simplicity here, since the goal is a cost ceiling
 * rather than precise shaping.
 */
class MemoryRateLimitStore implements RateLimitStore {
  private readonly counters = new Map<string, Counter>();
  private lastSweep = Date.now();

  async hit(key: string, rule: RateLimitRule): Promise<RateLimitResult> {
    const now = Date.now();
    this.sweep(now);

    const existing = this.counters.get(key);

    if (!existing || existing.resetAt <= now) {
      this.counters.set(key, {
        count: 1,
        resetAt: now + rule.windowSeconds * 1000,
      });
      return {
        allowed: true,
        remaining: rule.limit - 1,
        retryAfter: rule.windowSeconds,
      };
    }

    existing.count += 1;
    const retryAfter = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000)
    );

    if (existing.count > rule.limit) {
      return { allowed: false, remaining: 0, retryAfter };
    }

    return {
      allowed: true,
      remaining: rule.limit - existing.count,
      retryAfter,
    };
  }

  /** Drop expired counters so the map cannot grow without bound. */
  private sweep(now: number): void {
    if (now - this.lastSweep < 60_000) return;
    this.lastSweep = now;
    for (const [key, counter] of this.counters) {
      if (counter.resetAt <= now) this.counters.delete(key);
    }
  }
}

let store: RateLimitStore = new MemoryRateLimitStore();

/** Swap in a shared store (Redis, Postgres) for a cross-instance ceiling. */
export function setRateLimitStore(next: RateLimitStore): void {
  store = next;
}

export function checkRateLimit(
  key: string,
  rule: RateLimitRule
): Promise<RateLimitResult> {
  return store.hit(key, rule);
}

/**
 * Preset rules.
 *
 * `ai` is deliberately tight: those routes cost money per call.
 */
export const RATE_LIMITS = {
  /** Chat, tutor, summarize, quiz and paper generation. */
  ai: { limit: 20, windowSeconds: 60 },
  /** File uploads — bandwidth and storage cost. */
  upload: { limit: 10, windowSeconds: 60 },
  /** Ordinary authenticated reads and writes. */
  standard: { limit: 120, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitRule>;
