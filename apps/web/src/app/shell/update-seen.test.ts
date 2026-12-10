import { describe, expect, it } from "bun:test";

import { isFirstVisit, isUpdatedNoticeShown } from "./update-seen";

const UNREADABLE: string | null | undefined = undefined;

describe("isUpdatedNoticeShown", () => {
  it("shows a stable version newer than the one last seen", () => {
    expect(isUpdatedNoticeShown("1.3.0", "1.2.0")).toBe(true);
  });

  it("shows a stable version that follows its prerelease", () => {
    expect(isUpdatedNoticeShown("1.3.0", "1.3.0-rc.1")).toBe(true);
  });

  it("hides it on a first visit, with no version seen yet", () => {
    expect(isUpdatedNoticeShown("1.3.0", null)).toBe(false);
  });

  it("hides it when the running version is unknown", () => {
    expect(isUpdatedNoticeShown(null, "1.2.0")).toBe(false);
  });

  it("hides it for the same or an older version", () => {
    expect(isUpdatedNoticeShown("1.3.0", "1.3.0")).toBe(false);
    expect(isUpdatedNoticeShown("1.2.0", "1.3.0")).toBe(false);
  });

  it("hides it for a prerelease", () => {
    expect(isUpdatedNoticeShown("1.4.0-rc.1", "1.3.0")).toBe(false);
  });

  it("hides it when the stored version can't be read", () => {
    expect(isUpdatedNoticeShown("1.3.0", UNREADABLE)).toBe(false);
  });
});

describe("isFirstVisit", () => {
  it("records a known version when none was seen", () => {
    expect(isFirstVisit("1.3.0", null)).toBe(true);
  });

  it("replaces a stored value that isn't a version", () => {
    expect(isFirstVisit("1.3.0", "garbage")).toBe(true);
  });

  it("records nothing once a version was seen, or without one", () => {
    expect(isFirstVisit("1.3.0", "1.2.0")).toBe(false);
    expect(isFirstVisit(null, null)).toBe(false);
    expect(isFirstVisit("1.3.0", UNREADABLE)).toBe(false);
  });
});
