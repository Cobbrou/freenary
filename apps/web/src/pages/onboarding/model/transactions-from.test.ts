import { describe, expect, it } from "bun:test";

import { Temporal } from "temporal-polyfill";

import { defaultHistoryChoice, transactionsFromOf } from "./transactions-from";

const today = Temporal.PlainDate.from("2026-12-08");

const calendarMonth = {
  anchor: "DAY_OF_MONTH",
  country: null,
  startDay: 1,
} as const;

const fresh = defaultHistoryChoice(today);

const history = { ...fresh, mode: "history" } as const;

describe("transactionsFromOf", () => {
  it("starts a fresh account on the first day of the calendar month", () => {
    expect(transactionsFromOf(fresh, calendarMonth, today)?.toString()).toBe(
      "2026-12-01"
    );
  });

  it("starts a fresh account when the budget month started, so the salary paid before the 1st counts", () => {
    expect(
      transactionsFromOf(
        fresh,
        { anchor: "LAST_WORKING_DAY", country: "FR", startDay: 1 },
        today
      )?.toString()
    ).toBe("2026-11-30");
  });

  it("goes back the number of months or years the user picks", () => {
    expect(
      transactionsFromOf(
        { ...history, count: 6, period: "months" },
        calendarMonth,
        today
      )?.toString()
    ).toBe("2026-06-08");

    expect(
      transactionsFromOf(
        { ...history, count: 2, period: "years" },
        calendarMonth,
        today
      )?.toString()
    ).toBe("2024-12-08");
  });

  it("imports from the date the user picks", () => {
    expect(
      transactionsFromOf(
        { ...history, date: "2026-01-15", period: "date" },
        calendarMonth,
        today
      )?.toString()
    ).toBe("2026-01-15");
  });

  it("sets no limit for the whole history", () => {
    expect(
      transactionsFromOf({ ...history, period: "all" }, calendarMonth, today)
    ).toBeNull();
  });
});
