import { describe, expect, test } from "bun:test";

import { lazySingleton } from "./lazy-singleton";

describe("lazySingleton", () => {
  test("clears the cached promise on rejection so subsequent calls retry", async () => {
    let attempts = 0;

    const getHandler = lazySingleton(() => {
      attempts += 1;

      if (attempts === 1) {
        return Promise.reject(new Error("transient init failure"));
      }

      return Promise.resolve({ attempt: attempts, id: "handler" });
    });

    await expect(getHandler()).rejects.toThrow("transient init failure");

    const firstSuccess = await getHandler();
    const cachedSuccess = await getHandler();

    expect(firstSuccess).toEqual({ attempt: 2, id: "handler" });
    expect(cachedSuccess).toBe(firstSuccess);
    expect(attempts).toBe(2);
  });
});
