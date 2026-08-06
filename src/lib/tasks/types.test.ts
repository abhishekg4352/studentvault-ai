import { describe, expect, it } from "vitest";

import {
  daysAgo,
  daysBetween,
  localDateStr,
  rebuildDueAt,
  taskTimeToDate,
  timeOfDay,
} from "./types";

/**
 * These helpers drive task scheduling and daily rollover. They all work in
 * *local* time deliberately — a task due "today" must mean the user's today,
 * not UTC's — so the tests assert local-time behaviour rather than exact ISO
 * strings, which would be machine-dependent.
 */

describe("localDateStr", () => {
  it("formats as zero-padded YYYY-MM-DD", () => {
    expect(localDateStr(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("uses local calendar fields, not UTC", () => {
    // Late-evening local time can already be the next day in UTC; the task's
    // date must still be the local one.
    const lateEvening = new Date(2026, 5, 15, 23, 30);
    expect(localDateStr(lateEvening)).toBe("2026-06-15");
  });

  it("defaults to today", () => {
    expect(localDateStr()).toBe(localDateStr(new Date()));
  });
});

describe("daysAgo", () => {
  it("returns a date the requested number of days back", () => {
    expect(daysBetween(daysAgo(7), localDateStr())).toBe(7);
  });

  it("returns today for zero", () => {
    expect(daysAgo(0)).toBe(localDateStr());
  });
});

describe("daysBetween", () => {
  it("counts forward days", () => {
    expect(daysBetween("2026-01-01", "2026-01-08")).toBe(7);
  });

  it("returns zero for the same day", () => {
    expect(daysBetween("2026-01-01", "2026-01-01")).toBe(0);
  });

  it("returns a negative count when the second date is earlier", () => {
    expect(daysBetween("2026-01-08", "2026-01-01")).toBe(-7);
  });

  it("crosses month and year boundaries", () => {
    expect(daysBetween("2026-01-31", "2026-02-01")).toBe(1);
    expect(daysBetween("2025-12-31", "2026-01-01")).toBe(1);
  });

  it("counts the leap day in 2028", () => {
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
  });

  it("stays whole across a daylight-saving shift", () => {
    // A DST transition makes one day 23 or 25 hours long; rounding must keep
    // the count whole or recurring tasks drift by a day.
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
  });
});

describe("taskTimeToDate", () => {
  it("builds a timestamp at the given local time", () => {
    const iso = taskTimeToDate("2026-03-15", "09:30");
    expect(iso).not.toBeNull();

    const d = new Date(iso as string);
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(15);
    expect(d.getHours()).toBe(9);
    expect(d.getMinutes()).toBe(30);
  });

  it("handles midnight", () => {
    const d = new Date(taskTimeToDate("2026-03-15", "00:00") as string);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
  });

  it("returns null for a malformed time", () => {
    expect(taskTimeToDate("2026-03-15", "not-a-time")).toBeNull();
    expect(taskTimeToDate("2026-03-15", "")).toBeNull();
  });
});

describe("timeOfDay", () => {
  it("returns null when there is no timestamp", () => {
    expect(timeOfDay(null)).toBeNull();
  });

  it("round-trips with taskTimeToDate", () => {
    const iso = taskTimeToDate("2026-07-04", "17:05") as string;
    expect(timeOfDay(iso)).toBe("17:05");
  });

  it("zero-pads single-digit hours", () => {
    const iso = taskTimeToDate("2026-07-04", "07:05") as string;
    expect(timeOfDay(iso)).toBe("07:05");
  });
});

describe("rebuildDueAt", () => {
  it("moves the time of day onto a new date", () => {
    const original = taskTimeToDate("2026-01-01", "08:15") as string;
    const moved = rebuildDueAt(original, "2026-01-02") as string;

    const d = new Date(moved);
    expect(d.getDate()).toBe(2);
    expect(timeOfDay(moved)).toBe("08:15");
  });

  it("stays null when the task had no time set", () => {
    // Tasks without a timer must not acquire one during daily rollover.
    expect(rebuildDueAt(null, "2026-01-02")).toBeNull();
  });
});
