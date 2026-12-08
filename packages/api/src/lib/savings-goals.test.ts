import { describe, expect, it } from "bun:test";

import { Temporal } from "temporal-polyfill";

import { converterOf } from "../fx/converter";
import { rateBookOf } from "../fx/rate-book";
import {
  accountsSavedMinor,
  contributedMinor,
  goalProgressOf,
  monthsUntil,
} from "./savings-goals";

const today = Temporal.PlainDate.from("2026-12-02");
const day = (iso: string) => Temporal.PlainDate.from(iso);

const converter = converterOf(
  "EUR",
  rateBookOf([{ currency: "USD", date: day("2026-11-30"), ratePerEur: 1.25 }])
);

describe("monthsUntil", () => {
  it("counts whole months left before the target day", () => {
    expect(monthsUntil(today, day("2027-06-30"))).toBe(6);
    expect(monthsUntil(today, day("2027-06-01"))).toBe(5);
    expect(monthsUntil(today, day("2026-12-31"))).toBe(0);
  });
});

describe("goalProgressOf", () => {
  it("asks for the amount left spread over the months to the target date", () => {
    expect(
      goalProgressOf({
        savedMinor: 50_000,
        targetDate: day("2027-06-30"),
        targetMinor: 200_000,
        today,
      })
    ).toEqual({
      leftMinor: 150_000,
      monthlyNeededMinor: 25_000,
      overdue: false,
      reached: false,
      savedMinor: 50_000,
    });
  });

  it("rounds the monthly amount up and asks for everything left in the last month", () => {
    expect(
      goalProgressOf({
        savedMinor: 0,
        targetDate: day("2027-03-02"),
        targetMinor: 10_000,
        today,
      }).monthlyNeededMinor
    ).toBe(3334);

    expect(
      goalProgressOf({
        savedMinor: 0,
        targetDate: day("2026-12-20"),
        targetMinor: 10_000,
        today,
      }).monthlyNeededMinor
    ).toBe(10_000);
  });

  it("stops asking for a monthly amount once the goal is reached", () => {
    expect(
      goalProgressOf({
        savedMinor: 210_000,
        targetDate: day("2027-06-30"),
        targetMinor: 200_000,
        today,
      })
    ).toEqual({
      leftMinor: 0,
      monthlyNeededMinor: null,
      overdue: false,
      reached: true,
      savedMinor: 210_000,
    });
  });

  it("marks a goal whose target date has passed as overdue, with no monthly amount", () => {
    expect(
      goalProgressOf({
        savedMinor: 10_000,
        targetDate: day("2026-11-30"),
        targetMinor: 20_000,
        today,
      })
    ).toMatchObject({
      monthlyNeededMinor: null,
      overdue: true,
      reached: false,
    });
  });

  it("asks for no monthly amount without a target date", () => {
    expect(
      goalProgressOf({
        savedMinor: 0,
        targetDate: null,
        targetMinor: 20_000,
        today,
      })
    ).toMatchObject({ monthlyNeededMinor: null, overdue: false });
  });
});

describe("accountsSavedMinor", () => {
  it("sums the followed balances in the reporting currency", () => {
    expect(
      accountsSavedMinor(
        [
          { balanceMinor: 100_000, currency: "EUR", id: "a", type: "LIVRET_A" },
          { balanceMinor: 12_500, currency: "USD", id: "b", type: "SAVINGS" },
        ],
        converter,
        today
      )
    ).toBe(110_000);
  });

  it("counts nothing when no account is followed", () => {
    expect(accountsSavedMinor([], converter, today)).toBe(0);
  });
});

describe("contributedMinor", () => {
  it("counts money leaving for the category, less what came back", () => {
    expect(
      contributedMinor(
        [
          { amount: -30_000, currency: "EUR", date: day("2026-11-05") },
          { amount: -12_500, currency: "USD", date: day("2026-12-01") },
          { amount: 5000, currency: "EUR", date: day("2026-12-01") },
        ],
        converter
      )
    ).toBe(35_000);
  });
});
