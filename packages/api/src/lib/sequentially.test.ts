import { describe, expect, test } from "bun:test";

import { sequentially } from "./sequentially";

describe("sequentially", () => {
  test("runs one at a time, in order, and collects the results", async () => {
    const order: number[] = [];
    let active = 0;
    let peak = 0;

    const results = await sequentially([10, 20, 30], async (item, index) => {
      active += 1;
      peak = Math.max(peak, active);
      await Promise.resolve();
      order.push(index);
      active -= 1;

      return item * 2;
    });

    expect(results).toEqual([20, 40, 60]);
    expect(order).toEqual([0, 1, 2]);
    expect(peak).toBe(1);
  });

  test("stops at the first rejection and skips the rest", async () => {
    const seen: number[] = [];

    await expect(
      sequentially([1, 2, 3], (item) => {
        seen.push(item);

        if (item === 2) {
          return Promise.reject(new Error("boom"));
        }

        return Promise.resolve(item);
      })
    ).rejects.toThrow("boom");

    expect(seen).toEqual([1, 2]);
  });
});
