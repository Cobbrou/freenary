import { describe, expect, it } from "bun:test";

import {
  BoundedFailureMap,
  FAILURE_RETRY_AFTER_MS,
  MAX_FAILED_SIGNATURES,
  prismaClassificationStore,
} from "./store";

describe("BoundedFailureMap", () => {
  it("prunes expired entries on read and write", () => {
    let clock = 1000;
    const failures = new BoundedFailureMap({
      maxEntries: 10,
      now: () => clock,
      ttlMs: 500,
    });

    failures.set("first", clock);
    clock += 200;
    failures.set("second", clock);

    expect(failures.get("first")).toBe(1000);
    expect(failures.size).toBe(2);

    clock += 300;

    expect(failures.get("first")).toBeUndefined();
    expect(failures.size).toBe(1);

    clock += 200;
    failures.set("third", clock);

    expect(failures.size).toBe(1);
    expect(failures.get("second")).toBeUndefined();
    expect(failures.get("third")).toBe(1700);
  });

  it("evicts the oldest entries once the maximum size is reached", () => {
    let clock = 10_000;
    const failures = new BoundedFailureMap({
      maxEntries: 3,
      now: () => clock,
      ttlMs: FAILURE_RETRY_AFTER_MS,
    });

    for (let index = 0; index < 10; index += 1) {
      clock += 10;
      failures.set(`sig-${index}`, clock);
    }

    expect(failures.size).toBe(3);
    expect([...failures.keys()]).toEqual(["sig-7", "sig-8", "sig-9"]);
  });

  it("backs prismaClassificationStore.failedAt with a bounded failure map", () => {
    expect(prismaClassificationStore.failedAt).toBeInstanceOf(
      BoundedFailureMap
    );

    expect(MAX_FAILED_SIGNATURES).toBeGreaterThan(0);
  });
});
