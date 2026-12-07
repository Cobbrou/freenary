import { describe, expect, it } from "bun:test";


import {
  RATE_LIMIT_RETENTION_MS,
  isStaleRateLimitRow,
  rateLimitCutoff,
} from "./expired-rows-prune";


const now = new Date("2026-12-07T08:00:00.000Z");
const expectedCutoff = BigInt(now.getTime() - RATE_LIMIT_RETENTION_MS);
const staleLastRequest = BigInt(now.getTime() - RATE_LIMIT_RETENTION_MS - 1);
const freshLastRequest = BigInt(now.getTime() - RATE_LIMIT_RETENTION_MS + 1);


describe("rateLimitCutoff", () => {
  it("sits one retention period before now", () => {
    expect(rateLimitCutoff(now)).toBe(expectedCutoff);
  });
});


describe("isStaleRateLimitRow", () => {
  it("marks a row last seen more than 24 hours ago as stale", () => {
    expect(isStaleRateLimitRow(staleLastRequest, now)).toBe(true);
  });


  it("keeps a row last seen within the last 24 hours", () => {
    expect(isStaleRateLimitRow(freshLastRequest, now)).toBe(false);
  });


  it("keeps a row last seen exactly at the cutoff", () => {
    expect(isStaleRateLimitRow(expectedCutoff, now)).toBe(false);
  });
});
