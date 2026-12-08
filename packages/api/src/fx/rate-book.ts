import { Temporal } from "temporal-polyfill";

import { fromMinor, toMinor } from "../lib/money";

export const REFERENCE_CURRENCY = "EUR";

export interface RateRow {
  currency: string;
  date: Temporal.PlainDate;
  ratePerEur: number;
}

export interface RateBook {
  convert: (
    amountMinor: number,
    from: string,
    to: string,
    date: Temporal.PlainDate
  ) => number | null;
  latestDate: Temporal.PlainDate | null;
  rateOn: (currency: string, date: Temporal.PlainDate) => number | null;
}

interface DatedRate {
  day: Temporal.PlainDate;
  rate: number;
}

const lastAtOrBefore = (
  series: readonly DatedRate[],
  day: Temporal.PlainDate
): DatedRate | undefined => {
  let low = 0;
  let high = series.length - 1;
  let found: DatedRate | undefined;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const candidate = series[middle];

    if (candidate && Temporal.PlainDate.compare(candidate.day, day) <= 0) {
      found = candidate;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return found;
};

export const rateBookOf = (rows: readonly RateRow[]): RateBook => {
  const byCurrency = new Map<string, DatedRate[]>();
  let latestDay: Temporal.PlainDate | null = null;

  for (const row of rows) {
    const series = byCurrency.get(row.currency) ?? [];
    const day = row.date;

    series.push({ day, rate: row.ratePerEur });
    byCurrency.set(row.currency, series);
    latestDay =
      latestDay === null || Temporal.PlainDate.compare(day, latestDay) > 0
        ? day
        : latestDay;
  }

  for (const series of byCurrency.values()) {
    series.sort((a, b) => Temporal.PlainDate.compare(a.day, b.day));
  }

  const rateOn = (
    currency: string,
    date: Temporal.PlainDate
  ): number | null => {
    if (currency === REFERENCE_CURRENCY) {
      return 1;
    }

    const series = byCurrency.get(currency);

    return series ? (lastAtOrBefore(series, date)?.rate ?? null) : null;
  };

  return {
    convert: (amountMinor, from, to, date) => {
      if (from === to) {
        return amountMinor;
      }

      const fromRate = rateOn(from, date);
      const toRate = rateOn(to, date);

      if (fromRate === null || toRate === null) {
        return null;
      }

      const magnitude = toMinor(
        (fromMinor(Math.abs(amountMinor), from) / fromRate) * toRate,
        to
      );

      return amountMinor < 0 ? -magnitude : magnitude;
    },
    latestDate: latestDay,
    rateOn,
  };
};
