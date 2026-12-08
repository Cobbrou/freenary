import { Temporal } from "temporal-polyfill";

import { countsInListTotals } from "@/entities/budget";
import type { Transaction } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import type { Locale } from "@/paraglide/runtime.js";
import { bankDayOf, todayLocal } from "@/shared/lib/calendar-day";

export type TransactionGrouping = "day" | "week" | "month";

export interface GroupTotal {
  currency: string;
  total: number;
}

interface GroupHeader {
  type: "header";
  key: string;
  label: string;
  totals: GroupTotal[];
}

export type VirtualItem =
  | GroupHeader
  | { type: "tx"; key: string; tx: Transaction };

export const HEADER_HEIGHT = 40;
export const ROW_HEIGHT = 56;

const DAYS_PER_WEEK = 7;
const SUNDAY_OF_THE_SAME_WEEK = 6;
const TWO_DIGITS = 2;

const padded = (value: number) => String(value).padStart(TWO_DIGITS, "0");

const isoDay = (day: Temporal.PlainDate) =>
  `${day.year}-${padded(day.month)}-${padded(day.day)}`;

const mondayOfWeek = (day: Temporal.PlainDate): Temporal.PlainDate =>
  day.subtract({ days: day.dayOfWeek - 1 });

const weekOfMonth = (monday: Temporal.PlainDate): number => {
  const firstWeekdayOfMonth = monday.with({ day: 1 }).dayOfWeek % DAYS_PER_WEEK;

  return Math.ceil((monday.day + firstWeekdayOfMonth) / DAYS_PER_WEEK);
};

const monthKey = (day: Temporal.PlainDate) =>
  `${day.year}-${padded(day.month)}`;

const weekKey = (day: Temporal.PlainDate) => {
  const monday = mondayOfWeek(day);

  return `${monday.year}-W${padded(weekOfMonth(monday))}-${padded(monday.month)}-${padded(monday.day)}`;
};

export const groupKey = (
  dateStr: string,
  grouping: TransactionGrouping
): string => {
  const day = bankDayOf(dateStr);

  if (grouping === "month") {
    return monthKey(day);
  }

  if (grouping === "week") {
    return weekKey(day);
  }

  return isoDay(day);
};

const dayOfKey = (year = "", month = "", day = "1") =>
  Temporal.PlainDate.from({
    day: Number(day),
    month: Number(month),
    year: Number(year),
  });

const formatShortDate = (day: Temporal.PlainDate, locale: Locale) =>
  day.toLocaleString(locale, { day: "numeric", month: "short" });

const formatMonthKeyLabel = (key: string, locale: Locale): string => {
  const [year, month] = key.split("-");

  return dayOfKey(year, month).toLocaleString(locale, {
    month: "long",
    year: "numeric",
  });
};

const formatWeekKeyLabel = (key: string, locale: Locale): string => {
  const [year, , month, day] = key.split("-");
  const monday = dayOfKey(year, month, day);
  const sunday = monday.add({ days: SUNDAY_OF_THE_SAME_WEEK });

  return `${formatShortDate(monday, locale)} – ${formatShortDate(sunday, locale)}`;
};

const formatDayKeyLabel = (key: string, locale: Locale): string => {
  const today = todayLocal();

  if (key === isoDay(today)) {
    return m.budget_group_today();
  }

  if (key === isoDay(today.subtract({ days: 1 }))) {
    return m.budget_group_yesterday();
  }

  return Temporal.PlainDate.from(key).toLocaleString(locale, {
    day: "numeric",
    month: "long",
    weekday: "long",
  });
};

export const formatGroupLabel = (
  key: string,
  grouping: TransactionGrouping,
  locale: Locale
): string => {
  if (grouping === "month") {
    return formatMonthKeyLabel(key, locale);
  }

  if (grouping === "week") {
    return formatWeekKeyLabel(key, locale);
  }

  return formatDayKeyLabel(key, locale);
};

const addToGroupTotals = (totals: GroupTotal[], tx: Transaction) => {
  const amount = countsInListTotals(tx) ? tx.amount : 0;
  const inCurrency = totals.find((entry) => entry.currency === tx.currency);

  if (inCurrency) {
    inCurrency.total += amount;
  } else {
    totals.push({ currency: tx.currency, total: amount });
  }
};

export const buildVirtualItems = (
  transactions: Transaction[],
  grouping: TransactionGrouping,
  locale: Locale
): VirtualItem[] => {
  const items: VirtualItem[] = [];
  let currentKey = "";
  let header: GroupHeader | null = null;

  for (const tx of transactions) {
    const key = groupKey(tx.date, grouping);

    if (key !== currentKey || header === null) {
      currentKey = key;
      header = {
        key: `header-${tx.id}`,
        label: formatGroupLabel(key, grouping, locale),
        totals: [],
        type: "header",
      };

      items.push(header);
    }

    addToGroupTotals(header.totals, tx);
    items.push({ key: tx.id, tx, type: "tx" });
  }

  return items;
};
