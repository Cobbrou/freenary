import { afterAll, afterEach, expect, it, setSystemTime } from "bun:test";

import { CALENDAR_BUDGET_MONTH } from "@freenary/api/lib/budget-month";
import { Temporal } from "temporal-polyfill";

import { bankDayOf, utcDayRangeOf } from "@/shared/lib/calendar-day";
import { instantOf } from "@/shared/lib/date-boundary";

import { computeDateRange, formatPeriodLabel } from "./period";

const FIRST_OF_OCTOBER = "2026-10-01T00:00:00.000Z";
const OCTOBER = 9;
const HOST_TZ = process.env.TZ;

afterEach(() => {
  process.env.TZ = "America/Martinique";
  setSystemTime();
});

afterAll(() => {
  if (HOST_TZ === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = HOST_TZ;
  }
});

process.env.TZ = "America/Martinique";

it("counts a bank date of the 1st in its own month west of UTC", () => {
  expect(Temporal.Now.timeZoneId()).toBe("America/Martinique");

  const days = computeDateRange(2026, OCTOBER, "1M", CALENDAR_BUDGET_MONTH);
  const { from, to } = utcDayRangeOf(days);
  const bankDate = instantOf(FIRST_OF_OCTOBER);

  expect(bankDayOf(FIRST_OF_OCTOBER).toString()).toBe(days.from.toString());
  expect(
    Temporal.Instant.compare(bankDate, instantOf(from)) >= 0 &&
      Temporal.Instant.compare(bankDate, instantOf(to)) <= 0
  ).toBe(true);

  expect(formatPeriodLabel({ month: OCTOBER, year: 2026 }, "1M", "en")).toBe(
    "October 2026"
  );
});
