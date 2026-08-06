import { afterEach, describe, expect, it, vi } from "vitest";

import { checkRateLimit, RATE_LIMITS } from "./rate-limit";

const rule = { limit: 3, windowSeconds: 60 };

/** Unique key per test so the module-level store can't leak between them. */
let counter = 0;
const freshKey = () => `test-key-${counter++}`;

afterEach(() => {
  vi.useRealTimers();
});

describe("checkRateLimit", () => {
  it("allows requests up to the limit", async () => {
    const key = freshKey();

    for (let i = 0; i < rule.limit; i++) {
      const result = await checkRateLimit(key, rule);
      expect(result.allowed).toBe(true);
    }
  });

  it("reports remaining requests counting down to zero", async () => {
    const key = freshKey();

    expect((await checkRateLimit(key, rule)).remaining).toBe(2);
    expect((await checkRateLimit(key, rule)).remaining).toBe(1);
    expect((await checkRateLimit(key, rule)).remaining).toBe(0);
  });

  it("blocks the request that exceeds the limit", async () => {
    const key = freshKey();

    for (let i = 0; i < rule.limit; i++) await checkRateLimit(key, rule);

    const blocked = await checkRateLimit(key, rule);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("keeps blocking while the window is open", async () => {
    const key = freshKey();

    for (let i = 0; i < rule.limit + 3; i++) await checkRateLimit(key, rule);

    expect((await checkRateLimit(key, rule)).allowed).toBe(false);
  });

  it("returns a positive retryAfter when blocked", async () => {
    const key = freshKey();

    for (let i = 0; i < rule.limit; i++) await checkRateLimit(key, rule);

    const blocked = await checkRateLimit(key, rule);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(blocked.retryAfter).toBeLessThanOrEqual(rule.windowSeconds);
  });

  it("tracks each key independently", async () => {
    const a = freshKey();
    const b = freshKey();

    for (let i = 0; i < rule.limit; i++) await checkRateLimit(a, rule);

    expect((await checkRateLimit(a, rule)).allowed).toBe(false);
    // A different user (or route) must be unaffected by A's exhaustion.
    expect((await checkRateLimit(b, rule)).allowed).toBe(true);
  });

  it("allows requests again once the window expires", async () => {
    vi.useFakeTimers();
    const key = freshKey();

    for (let i = 0; i < rule.limit; i++) await checkRateLimit(key, rule);
    expect((await checkRateLimit(key, rule)).allowed).toBe(false);

    vi.advanceTimersByTime(rule.windowSeconds * 1000 + 1);

    expect((await checkRateLimit(key, rule)).allowed).toBe(true);
  });
});

describe("RATE_LIMITS presets", () => {
  it("keeps the AI limit tighter than the standard limit", () => {
    // AI routes cost money per call, so they must never be the looser bucket.
    expect(RATE_LIMITS.ai.limit).toBeLessThan(RATE_LIMITS.standard.limit);
  });

  it("defines a positive window for every preset", () => {
    for (const rule of Object.values(RATE_LIMITS)) {
      expect(rule.limit).toBeGreaterThan(0);
      expect(rule.windowSeconds).toBeGreaterThan(0);
    }
  });
});
