import { describe, expect, it } from "bun:test";

import { ORPCError } from "@orpc/client";

import { isDashboardNotFoundError } from "./is-dashboard-not-found-error";

describe("isDashboardNotFoundError", () => {
  it("returns true for a NOT_FOUND ORPCError", () => {
    const error = new ORPCError("NOT_FOUND", {
      message: "Dashboard not found",
    });

    expect(isDashboardNotFoundError(error)).toBe(true);
  });

  it("returns false for a non-NOT_FOUND ORPCError", () => {
    const error = new ORPCError("INTERNAL_SERVER_ERROR", {
      message: "Internal server error",
    });

    expect(isDashboardNotFoundError(error)).toBe(false);
  });

  it("returns false for a plain error", () => {
    expect(isDashboardNotFoundError(new Error("boom"))).toBe(false);
  });

  it("returns false for null", () => {
    expect(isDashboardNotFoundError(null)).toBe(false);
  });
});
