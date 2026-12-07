import { describe, expect, test } from "bun:test";


import {
  RATE_LIMIT_RETENTION_MS,
  isStaleRateLimitRow,
  rateLimitCutoff,
} from "./expired-rows-prune";


describe("rateLimitCutoff", () => {
  test("sits one retention period before now", () => {
    const now = new Date("2026-12-07T08:00:00.000Z");
    const expected = BigInt(now.getTime() - RATE_LIMIT_RETENTION_MS);

    expect(rateLimitCutoff(now)).toBe(expected);
  });
});


describe("isStaleRateLimitRow", () => {
  test("marks a row last seen more than 24 hours ago as stale", () => {
    const now = new Date("2026-12-07T08:00:00.000Z");
    const lastRequest = BigInt(now.getTime() - RATE_LIMIT_RETENTION_MS - 1);

    expect(isStaleRateLimitRow(lastRequest, now)).toBe(true);
  });


  test("keeps a row last seen within the last 24 hours", () => {
    const now = new Date("2026-12-07T08:00:00.000Z");
    const lastRequest = BigInt(now.getTime() - RATE_LIMIT_RETENTION_MS + 1);

    expect(isStaleRateLimitRow(lastRequest, now)).toBe(false);
  });


  test("keeps a row last seen exactly at the cutoff", () => {
    const now = new Date("2026-12-07T08:00:00.000Z");
    const lastRequest = BigInt(now.getTime() - RATE_LIMIT_RETENTION_MS);

    expect(isStaleRateLimitRow(lastRequest, now)).toBe(false);
  });
});
