import { describe, expect, test } from "bun:test";

import { Temporal } from "temporal-polyfill";

import {
  budgetMonthKey,
  budgetMonthKeysBetween,
  budgetMonthOfDay,
  budgetMonthRange,
  budgetMonthsRange,
  budgetMonthStartDaySchema,
  shiftBudgetMonth,
} from "./budget-month";
import type { BudgetMonthRange, BudgetMonthRule } from "./budget-month";

const JANUARY = 0;
const FEBRUARY = 1;
const MARCH = 2;
const APRIL = 3;
const MAY = 4;
const JUNE = 5;
const JULY = 6;
const AUGUST = 7;
const DECEMBER = 11;

const onDay = (startDay: number): BudgetMonthRule => ({
  anchor: "DAY_OF_MONTH",
  startDay,
});

const LAST_DAY: BudgetMonthRule = { anchor: "LAST_DAY" };

const lastWorkingDay = (country: string | null): BudgetMonthRule => ({
  anchor: "LAST_WORKING_DAY",
  country,
});

const firstWorkingDay = (country: string | null): BudgetMonthRule => ({
  anchor: "FIRST_WORKING_DAY",
  country,
});

const day = (iso: string) => Temporal.PlainDate.from(iso);

const isoRange = ({ from, to }: BudgetMonthRange) => [
  from.toString(),
  to.toString(),
];

describe("budgetMonthRange on a day of the month", () => {
  test("is the calendar month when the month starts on the 1st", () => {
    expect(
      isoRange(budgetMonthRange({ month: FEBRUARY, year: 2026 }, onDay(1)))
    ).toEqual(["2026-02-01", "2026-02-28"]);
  });

  test("starts in the named month up to the 15th", () => {
    expect(
      isoRange(budgetMonthRange({ month: JANUARY, year: 2026 }, onDay(5)))
    ).toEqual(["2026-01-05", "2026-02-04"]);
  });

  test("starts in the month before from the 16th", () => {
    expect(
      isoRange(budgetMonthRange({ month: FEBRUARY, year: 2026 }, onDay(28)))
    ).toEqual(["2026-01-28", "2026-02-27"]);
  });

  test("crosses the year boundary", () => {
    expect(
      isoRange(budgetMonthRange({ month: JANUARY, year: 2026 }, onDay(25)))
    ).toEqual(["2025-12-25", "2026-01-24"]);
  });
});

describe("budgetMonthRange on the last day", () => {
  test("follows the length of each month", () => {
    expect(
      isoRange(budgetMonthRange({ month: MARCH, year: 2027 }, LAST_DAY))
    ).toEqual(["2027-02-28", "2027-03-30"]);
  });

  test("starts on February 29 in a leap year", () => {
    expect(
      isoRange(budgetMonthRange({ month: MARCH, year: 2028 }, LAST_DAY))
    ).toEqual(["2028-02-29", "2028-03-30"]);
  });
});

describe("budgetMonthRange on the last working day", () => {
  test("moves back to Friday when the month ends on a weekend", () => {
    expect(
      isoRange(
        budgetMonthRange({ month: JUNE, year: 2026 }, lastWorkingDay("FR"))
      )
    ).toEqual(["2026-05-29", "2026-06-29"]);
  });

  test("skips a public holiday of the chosen country", () => {
    const withoutCountry = budgetMonthRange(
      { month: APRIL, year: 2024 },
      lastWorkingDay(null)
    ).from;

    const goodFridayInGermany = budgetMonthRange(
      { month: APRIL, year: 2024 },
      lastWorkingDay("DE")
    ).from;

    expect(withoutCountry.toString()).toBe("2024-03-29");
    expect(goodFridayInGermany.toString()).toBe("2024-03-28");
  });

  test("keeps a working last day, February 29 included", () => {
    expect(
      budgetMonthRange(
        { month: MARCH, year: 2028 },
        lastWorkingDay("FR")
      ).from.toString()
    ).toBe("2028-02-29");
  });
});

const startOf = (month: number, year: number, country: string | null) =>
  budgetMonthRange({ month, year }, firstWorkingDay(country)).from.toString();

describe("budgetMonthRange on the first working day", () => {
  test("moves forward to Monday when the 1st is a Saturday", () => {
    expect(startOf(AUGUST, 2026, null)).toBe("2026-08-03");
  });

  test("moves forward to Monday when the 1st is a Sunday", () => {
    expect(startOf(MARCH, 2026, null)).toBe("2026-03-02");
  });

  test("skips 1 May in France", () => {
    expect(startOf(MAY, 2025, null)).toBe("2025-05-01");
    expect(startOf(MAY, 2025, "FR")).toBe("2025-05-02");
  });

  test("skips 1 January and the weekend after it", () => {
    expect(startOf(JANUARY, 2027, "FR")).toBe("2027-01-04");
  });

  test("ends the day before the next first working day", () => {
    expect(
      isoRange(
        budgetMonthRange({ month: JULY, year: 2026 }, firstWorkingDay("FR"))
      )
    ).toEqual(["2026-07-01", "2026-08-02"]);
  });
});

describe("budgetMonthOfDay", () => {
  test("places every day of a period in the month that names it", () => {
    const rules = [
      onDay(1),
      onDay(5),
      onDay(15),
      onDay(16),
      onDay(28),
      LAST_DAY,
      lastWorkingDay("FR"),
      firstWorkingDay("FR"),
    ];

    for (const rule of rules) {
      for (const month of [JANUARY, FEBRUARY, MARCH, MAY, DECEMBER]) {
        const named = { month, year: 2028 };
        const { from, to } = budgetMonthRange(named, rule);

        expect(budgetMonthOfDay(from, rule)).toEqual(named);
        expect(budgetMonthOfDay(to, rule)).toEqual(named);
      }
    }
  });

  test("moves a salary paid on the last working day to the next month", () => {
    expect(budgetMonthOfDay(day("2026-05-29"), lastWorkingDay("FR"))).toEqual({
      month: JUNE,
      year: 2026,
    });

    expect(budgetMonthOfDay(day("2026-05-28"), lastWorkingDay("FR"))).toEqual({
      month: MAY,
      year: 2026,
    });
  });

  test("keeps a day before the start in the previous period", () => {
    expect(budgetMonthOfDay(day("2026-01-04"), onDay(5))).toEqual({
      month: DECEMBER,
      year: 2025,
    });
  });
});

describe("budgetMonthsRange and budgetMonthKeysBetween", () => {
  test("span several budget months ending on the given one", () => {
    const range = budgetMonthsRange(
      { month: FEBRUARY, year: 2026 },
      3,
      onDay(25)
    );

    expect(isoRange(range)).toEqual(["2025-11-25", "2026-02-24"]);

    expect(budgetMonthKeysBetween(range.from, range.to, onDay(25))).toEqual([
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
  });
});

describe("shiftBudgetMonth and budgetMonthKey", () => {
  test("wrap around the year", () => {
    expect(
      budgetMonthKey(shiftBudgetMonth({ month: JANUARY, year: 2026 }, -1))
    ).toBe("2025-12");

    expect(
      budgetMonthKey(shiftBudgetMonth({ month: DECEMBER, year: 2025 }, 2))
    ).toBe("2026-02");
  });
});

describe("budgetMonthStartDaySchema", () => {
  test("accepts the 1st to the 28th only", () => {
    expect(budgetMonthStartDaySchema.safeParse(1).success).toBe(true);
    expect(budgetMonthStartDaySchema.safeParse(28).success).toBe(true);
    expect(budgetMonthStartDaySchema.safeParse(0).success).toBe(false);
    expect(budgetMonthStartDaySchema.safeParse(29).success).toBe(false);
  });
});
