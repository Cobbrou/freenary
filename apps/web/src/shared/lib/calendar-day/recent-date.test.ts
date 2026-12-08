import { describe, expect, it } from "bun:test";

import { Temporal } from "temporal-polyfill";

import { recentDateLabel } from "./recent-date";

const day = (value: string) => Temporal.PlainDate.from(value);

const today = day("2026-11-18");

describe("recentDateLabel", () => {
  it("names today and yesterday", () => {
    expect(recentDateLabel(day("2026-11-18"), today, "en")).toBe("Today");
    expect(recentDateLabel(day("2026-11-17"), today, "en")).toBe("Yesterday");
    expect(recentDateLabel(day("2026-11-18"), today, "fr")).toBe("Aujourd’hui");
  });

  it("shows the day and month within the year, and the year before it", () => {
    expect(recentDateLabel(day("2026-11-04"), today, "en")).toBe("Nov 4");
    expect(recentDateLabel(day("2025-10-28"), today, "en")).toBe(
      "Oct 28, 2025"
    );
  });
});
