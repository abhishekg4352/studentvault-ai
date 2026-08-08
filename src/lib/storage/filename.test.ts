import { describe, expect, it } from "vitest";

import { sanitizeStorageFilename } from "./filename";

describe("sanitizeStorageFilename", () => {
  it("leaves an already-safe filename untouched", () => {
    expect(sanitizeStorageFilename("Physics-Chapter-4.pdf", "x")).toBe(
      "Physics-Chapter-4.pdf"
    );
  });

  it("fixes the exact filename that failed in production", () => {
    // Reported error: Invalid key: .../Signals-4[1].pdf — Supabase Storage
    // rejects `[` and `]` as object-key characters.
    const result = sanitizeStorageFilename("Signals-4[1].pdf", "fallback");
    expect(result).not.toContain("[");
    expect(result).not.toContain("]");
    expect(result.endsWith(".pdf")).toBe(true);
  });

  it("replaces spaces", () => {
    expect(sanitizeStorageFilename("Abhi journal.docx", "x")).toBe(
      "Abhi-journal.docx"
    );
  });

  it("strips other S3-unsafe characters (#, %, &, +, ?)", () => {
    const result = sanitizeStorageFilename("notes#1 100% done & more?.pdf", "x");
    expect(result).toMatch(/^[a-zA-Z0-9._-]+$/);
  });

  it("collapses runs of replaced characters into one dash", () => {
    expect(sanitizeStorageFilename("a   b.pdf", "x")).toBe("a-b.pdf");
  });

  it("keeps a purely alphanumeric extension", () => {
    expect(sanitizeStorageFilename("report.PDF", "x")).toBe("report.PDF");
  });

  it("handles a file with no extension", () => {
    expect(sanitizeStorageFilename("README", "x")).toBe("README");
  });

  it("handles a dotfile as having no extension, not an empty base", () => {
    // lastIndexOf(".") === 0 must not be treated as an extension boundary —
    // the leading dot is part of the base name, stripped by sanitizing, and
    // the fallback should NOT trigger since "gitignore" is a valid result.
    expect(sanitizeStorageFilename(".gitignore", "fallback")).toBe("gitignore");
  });

  it("falls back when the sanitized base is empty", () => {
    expect(sanitizeStorageFilename("???.pdf", "fallback-id")).toBe(
      "fallback-id.pdf"
    );
  });

  it("falls back when the whole name sanitizes to nothing", () => {
    expect(sanitizeStorageFilename("???", "fallback-id")).toBe("fallback-id");
  });

  it("trims leading and trailing dashes and dots produced by sanitizing", () => {
    const result = sanitizeStorageFilename("[[[report]]].pdf", "x");
    expect(result.startsWith("-")).toBe(false);
    expect(result).toBe("report.pdf");
  });

  it("caps an extremely long base name", () => {
    const result = sanitizeStorageFilename("a".repeat(500) + ".pdf", "x");
    expect(result.length).toBeLessThanOrEqual(150 + ".pdf".length);
  });

  it("never returns a key containing a path separator", () => {
    // Defence in depth: even though callers control the directory prefix,
    // the filename segment itself must never be able to escape it.
    const result = sanitizeStorageFilename("../../etc/passwd", "x");
    expect(result).not.toContain("/");
    expect(result).not.toContain("\\");
  });
});
