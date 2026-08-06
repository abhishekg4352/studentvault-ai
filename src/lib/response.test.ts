import { describe, expect, it } from "vitest";

import { jsonError, jsonOk, sseEncode, SSE_HEADERS } from "./response";

async function body(res: Response): Promise<Record<string, unknown>> {
  return (await res.json()) as Record<string, unknown>;
}

describe("jsonOk", () => {
  it("wraps the payload under data with ok: true", async () => {
    const res = jsonOk({ id: "abc" });
    expect(res.status).toBe(200);
    expect(await body(res)).toEqual({ ok: true, data: { id: "abc" } });
  });

  it("omits meta when not provided", async () => {
    expect(await body(jsonOk({ a: 1 }))).not.toHaveProperty("meta");
  });

  it("includes meta when provided", async () => {
    const res = jsonOk([1, 2], { meta: { total: 2, cached: true } });
    expect(await body(res)).toEqual({
      ok: true,
      data: [1, 2],
      meta: { total: 2, cached: true },
    });
  });

  it("supports a custom status", () => {
    expect(jsonOk({}, { status: 201 }).status).toBe(201);
  });

  it("sets a JSON content type", () => {
    expect(jsonOk({}).headers.get("Content-Type")).toBe("application/json");
  });

  it("preserves null and empty payloads rather than dropping data", async () => {
    // `data: null` must still be present, or clients can't distinguish
    // "no value" from "malformed response".
    expect(await body(jsonOk(null))).toEqual({ ok: true, data: null });
  });
});

describe("jsonError", () => {
  it("reports ok: false with the message", async () => {
    const res = jsonError("Not allowed", 403);
    expect(res.status).toBe(403);
    expect(await body(res)).toEqual({ ok: false, error: "Not allowed" });
  });

  it("defaults to 400", () => {
    expect(jsonError("bad").status).toBe(400);
  });

  it("never emits a data key", async () => {
    expect(await body(jsonError("x", 500))).not.toHaveProperty("data");
  });

  it("passes extra headers through", () => {
    // Retry-After on a 429 must survive, or clients can't back off correctly.
    const res = jsonError("Too many requests", 429, {
      headers: { "Retry-After": "30" },
    });
    expect(res.headers.get("Retry-After")).toBe("30");
    expect(res.headers.get("Content-Type")).toBe("application/json");
  });
});

describe("envelope discriminant", () => {
  it("lets a client narrow on ok alone", async () => {
    for (const res of [jsonOk({ v: 1 }), jsonError("nope")]) {
      const parsed = await body(res);
      expect(typeof parsed.ok).toBe("boolean");
      expect("data" in parsed).toBe(parsed.ok === true);
      expect("error" in parsed).toBe(parsed.ok === false);
    }
  });
});

describe("SSE helpers", () => {
  it("encodes a chunk as a data frame ending in a blank line", () => {
    expect(sseEncode({ type: "delta", content: "hi" })).toBe(
      'data: {"type":"delta","content":"hi"}\n\n'
    );
  });

  it("disables proxy buffering", () => {
    // Without this, proxies buffer the whole response and streaming is lost.
    expect(SSE_HEADERS["X-Accel-Buffering"]).toBe("no");
  });
});
