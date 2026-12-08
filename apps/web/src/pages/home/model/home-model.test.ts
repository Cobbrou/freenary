import { describe, expect, test } from "bun:test";

import { Temporal } from "temporal-polyfill";

import { budgetTotalsOf } from "./home-hero";
import { averageMonthlySaving, projectNetWorth } from "./net-worth-projection";

describe("budgetTotalsOf", () => {
  test("sums only planned lines", () => {
    expect(
      budgetTotalsOf([
        { actual: 500, planned: 1000 },
        { actual: 300, planned: 0 },
        { actual: 1200, planned: 1000 },
      ])
    ).toEqual({ plannedMinor: 2000, spentMinor: 1700 });
  });

  test("is null without a budget", () => {
    expect(budgetTotalsOf([{ actual: 300, planned: 0 }])).toBeNull();
  });
});

describe("projectNetWorth", () => {
  const today = Temporal.PlainDate.from("2025-11-15");

  test("averages monthly saving", () => {
    expect(averageMonthlySaving([100, 200, 600])).toBe(300);
    expect(averageMonthlySaving([])).toBe(0);
  });

  test("extends today's net worth by the average saving with a band", () => {
    const projection = projectNetWorth({
      history: [
        { balanceMinor: 900, date: "2025-10-31" },
        { balanceMinor: 1000, date: "2025-11-15" },
      ],
      investedMinor: 10_000,
      monthlyNet: [100, 300],
      netWorthMinor: 1000,
      today,
    });

    expect(projection.todayIndex).toBe(1);
    expect(projection.projectedMinor).toBe(1000 + 200 * 6);
    expect(projection.rows.at(-1)).toMatchObject({
      lowerMinor: 2200 - 500,
      upperMinor: 2200 + 500,
      valueMinor: 2200,
    });

    expect(projection.rows[1]?.lowerMinor).toBe(1000);
  });
});
