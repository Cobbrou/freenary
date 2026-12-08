import prisma from "@freenary/db";
import { Array as Arr } from "effect";
import { Temporal } from "temporal-polyfill";

import type { Converter } from "../fx/converter";
import { cashFlowAccountsOf } from "../lib/account-types";
import { countedWholeWhere } from "../lib/counted-transactions";
import type { SpendingCategory } from "../lib/taxonomy";
import { resolveCategorySlug } from "../lib/taxonomy";
import {
  dateFromInstant,
  instantFromDate,
  plainDateOfInstant,
} from "../lib/temporal";
import type { Iso4217Currency, OutgoingNegativeMinorUnits } from "./types";

export type RecurrenceKind = "behavioral" | "fixed";

export type RecurrenceConfidence = "confirmed" | "likely" | "pattern";

export type RecurrenceFrequency =
  | "weekly"
  | "monthly"
  | "quarterly"
  | "annual"
  | "irregular";

export interface RecurringExpense {
  merchantKey: string;
  merchantName: string | null;
  category: SpendingCategory;
  intervalDays: number;
  frequency: RecurrenceFrequency;
  typicalAmountMinor: number;
  currency: Iso4217Currency;
  reportingAmountMinor: number | null;
  occurrences: number;
  lastSeen: Temporal.Instant;
  nextExpected: Temporal.Instant;
  amountSpread: number;
  intervalSpread: number;
  kind: RecurrenceKind;
  confidence: RecurrenceConfidence;
}

interface FrequencyBand {
  label: RecurrenceFrequency;
  maxDays: number;
  minDays: number;
  minOccurrences: number;
}

export interface RecurrenceSignals {
  amountSpread: number;
  frequency: RecurrenceFrequency;
  intervalSpread: number;
  occurrences: number;
}

export interface RecurrenceClass {
  confidence: RecurrenceConfidence;
  kind: RecurrenceKind;
}

export interface RecurrenceTransaction {
  amount: OutgoingNegativeMinorUnits;
  category: string | null;
  counterpartyName: string | null;
  currency: Iso4217Currency;
  date: Temporal.Instant;
  merchantKey: string | null;
  originalAmount?: number | null;
  originalCurrency?: string | null;
  resolvedCategory: string | null;
}

export interface RecurrenceWindow {
  from: Temporal.Instant;
  to: Temporal.Instant;
}

export interface RecurringMonthTotals {
  behavioralMinor: number;
  discretionaryMinor: number;
  fixedMinor: number;
  month: string;
}

export interface RecurringDetection {
  expenses: RecurringExpense[];
  months: RecurringMonthTotals[];
  unconvertedCount: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const OBSERVATION_WINDOW_MS = 365 * MS_PER_DAY;

const ANNUAL_MAX_DAYS = 395;

const CADENCE_LOOKBACK_MS = 2 * ANNUAL_MAX_DAYS * MS_PER_DAY;

const FREQUENCY_BANDS: readonly FrequencyBand[] = [
  { label: "weekly", maxDays: 9, minDays: 5, minOccurrences: 4 },
  { label: "monthly", maxDays: 35, minDays: 25, minOccurrences: 3 },
  { label: "quarterly", maxDays: 100, minDays: 80, minOccurrences: 2 },
  {
    label: "annual",
    maxDays: ANNUAL_MAX_DAYS,
    minDays: 340,
    minOccurrences: 2,
  },
];

const IRREGULAR_MIN_OCCURRENCES = 4;
const IRREGULAR_MIN_DAYS = 10;
const IRREGULAR_MAX_DAYS = 400;

export const STABLE_AMOUNT_SPREAD = 0.05;

export const VARIABLE_AMOUNT_SPREAD = 0.25;

export const REGULAR_INTERVAL_SPREAD = 0.2;

const CONFIRMED_MIN_OCCURRENCES = 3;

const MIN_OCCURRENCES_FOR_AN_INTERVAL = 2;

const median = (sorted: number[]): number => {
  const mid = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  }

  return sorted[mid] ?? 0;
};

const mode = <T>(values: Arr.NonEmptyReadonlyArray<T>): T => {
  const counts = new Map<T, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  let [best] = values;
  let bestCount = 0;

  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  }

  return best;
};

const classifyFrequency = (
  medianInterval: number,
  occurrences: number
): RecurrenceFrequency | null => {
  for (const { label, maxDays, minDays, minOccurrences } of FREQUENCY_BANDS) {
    if (medianInterval >= minDays && medianInterval <= maxDays) {
      return occurrences < minOccurrences ? null : label;
    }
  }

  const readsAsIrregular =
    occurrences >= IRREGULAR_MIN_OCCURRENCES &&
    medianInterval >= IRREGULAR_MIN_DAYS &&
    medianInterval <= IRREGULAR_MAX_DAYS;

  return readsAsIrregular ? "irregular" : null;
};

const relativeSpread = (values: number[]): number => {
  const sorted = values.toSorted((a, b) => a - b);
  const centre = median(sorted);

  if (centre === 0) {
    return 0;
  }

  const deviations = sorted
    .map((value) => Math.abs(value - centre))
    .toSorted((a, b) => a - b);

  return median(deviations) / centre;
};

export const classifyRecurrence = ({
  amountSpread,
  frequency,
  intervalSpread,
  occurrences,
}: RecurrenceSignals): RecurrenceClass => {
  const scheduled =
    frequency !== "irregular" &&
    intervalSpread <= REGULAR_INTERVAL_SPREAD &&
    amountSpread <= VARIABLE_AMOUNT_SPREAD;

  if (!scheduled) {
    return { confidence: "pattern", kind: "behavioral" };
  }

  const confirmed =
    amountSpread <= STABLE_AMOUNT_SPREAD &&
    occurrences >= CONFIRMED_MIN_OCCURRENCES;

  return { confidence: confirmed ? "confirmed" : "likely", kind: "fixed" };
};

const isInWindow = (
  tx: RecurrenceTransaction,
  window: RecurrenceWindow
): boolean =>
  Temporal.Instant.compare(tx.date, window.from) >= 0 &&
  Temporal.Instant.compare(tx.date, window.to) <= 0;

const inWindowByMerchant = (
  transactions: RecurrenceTransaction[],
  window: RecurrenceWindow
): Map<string, RecurrenceTransaction[]> => {
  const groups = new Map<string, RecurrenceTransaction[]>();

  for (const tx of transactions) {
    if (tx.merchantKey === null || !isInWindow(tx, window)) {
      continue;
    }

    const existing = groups.get(tx.merchantKey);

    if (existing) {
      existing.push(tx);
    } else {
      groups.set(tx.merchantKey, [tx]);
    }
  }

  return groups;
};

const daysBetweenConsecutive = (
  txs: readonly RecurrenceTransaction[]
): number[] => {
  const intervals: number[] = [];

  let previous: RecurrenceTransaction | undefined;

  for (const current of txs) {
    if (previous) {
      const gapMs =
        current.date.epochMilliseconds - previous.date.epochMilliseconds;

      intervals.push(Math.round(gapMs / MS_PER_DAY));
    }

    previous = current;
  }

  return intervals;
};

export const stableAmounts = (
  txs: readonly RecurrenceTransaction[]
): number[] => {
  const [first] = txs;
  const madeIn = first?.originalCurrency ?? null;
  const sameOriginal =
    madeIn !== null &&
    txs.every(
      (tx) =>
        tx.originalCurrency === madeIn &&
        tx.originalAmount !== null &&
        tx.originalAmount !== undefined
    );

  return txs.map((tx) =>
    Math.abs(sameOriginal ? (tx.originalAmount ?? tx.amount) : tx.amount)
  );
};

const inLastCurrency = (
  txs: Arr.NonEmptyArray<RecurrenceTransaction>
): RecurrenceTransaction[] => {
  const { currency } = Arr.lastNonEmpty(txs);

  return txs.filter((tx) => tx.currency === currency);
};

const recurringFrom = (
  merchantKey: string,
  merchantTxs: Arr.NonEmptyArray<RecurrenceTransaction>
): RecurringExpense | null => {
  merchantTxs.sort((a, b) => Temporal.Instant.compare(a.date, b.date));

  const txs = inLastCurrency(merchantTxs);

  if (!Arr.isArrayNonEmpty(txs)) {
    return null;
  }

  const intervals = daysBetweenConsecutive(txs).toSorted((a, b) => a - b);
  const medianInterval = median(intervals);
  const frequency = classifyFrequency(medianInterval, txs.length);

  if (frequency === null) {
    return null;
  }

  const amounts = txs
    .map((tx) => Math.abs(tx.amount))
    .toSorted((a, b) => a - b);

  const amountSpread = relativeSpread(stableAmounts(txs));
  const intervalSpread = relativeSpread(intervals);
  const { confidence, kind } = classifyRecurrence({
    amountSpread,
    frequency,
    intervalSpread,
    occurrences: txs.length,
  });

  const lastTx = Arr.lastNonEmpty(txs);
  const storedCategories = txs.flatMap((tx) => {
    const category = tx.category ?? tx.resolvedCategory;

    return category === null ? [] : [category];
  });

  const modalCategory = Arr.isArrayNonEmpty(storedCategories)
    ? mode(storedCategories)
    : "uncategorised";

  return {
    amountSpread,
    category: resolveCategorySlug(modalCategory) ?? "uncategorised",
    confidence,
    currency: lastTx.currency,
    frequency,
    intervalDays: Math.round(medianInterval),
    intervalSpread,
    kind,
    lastSeen: lastTx.date,
    merchantKey,
    merchantName: lastTx.counterpartyName,
    nextExpected: lastTx.date.add({
      milliseconds: medianInterval * MS_PER_DAY,
    }),
    occurrences: txs.length,
    reportingAmountMinor: null,
    typicalAmountMinor: Math.round(median(amounts)),
  };
};

export const recurringInWindow = (
  transactions: RecurrenceTransaction[],
  window: RecurrenceWindow
): RecurringExpense[] => {
  const detected: RecurringExpense[] = [];

  for (const [merchantKey, txs] of inWindowByMerchant(transactions, window)) {
    if (
      txs.length < MIN_OCCURRENCES_FOR_AN_INTERVAL ||
      !Arr.isArrayNonEmpty(txs)
    ) {
      continue;
    }

    const expense = recurringFrom(merchantKey, txs);

    if (expense) {
      detected.push(expense);
    }
  }

  detected.sort((a, b) => b.typicalAmountMinor - a.typicalAmountMinor);

  return detected;
};

export const cadenceWindow = (
  from: Temporal.Instant,
  to: Temporal.Instant
): RecurrenceWindow => ({
  from: from.subtract({ milliseconds: OBSERVATION_WINDOW_MS }),
  to: to.add({ milliseconds: OBSERVATION_WINDOW_MS }),
});

export const trailingYear = (
  to: Temporal.Instant = Temporal.Now.instant()
): RecurrenceWindow => ({
  from: to.subtract({ milliseconds: OBSERVATION_WINDOW_MS }),
  to,
});

export const trailingCadence = (
  to: Temporal.Instant = Temporal.Now.instant()
): RecurrenceWindow => ({
  from: to.subtract({ milliseconds: CADENCE_LOOKBACK_MS }),
  to,
});

const longestGapDays = (frequency: RecurrenceFrequency): number =>
  FREQUENCY_BANDS.find((band) => band.label === frequency)?.maxDays ??
  IRREGULAR_MAX_DAYS;

export const stillRecurring = (
  expense: RecurringExpense,
  asOf: Temporal.Instant
): boolean =>
  asOf.epochMilliseconds - expense.lastSeen.epochMilliseconds <=
  longestGapDays(expense.frequency) * MS_PER_DAY;

export const recurringMonthsInWindow = (
  transactions: RecurrenceTransaction[],
  window: RecurrenceWindow,
  expenses: RecurringExpense[],
  amountOf: (tx: RecurrenceTransaction) => number | null = (tx) => tx.amount
): RecurringMonthTotals[] => {
  const kinds = new Map(expenses.map((e) => [e.merchantKey, e.kind]));
  const months = new Map<string, RecurringMonthTotals>();

  for (const tx of transactions) {
    if (!isInWindow(tx, window)) {
      continue;
    }

    const converted = amountOf(tx);

    if (converted === null) {
      continue;
    }

    const month = tx.date
      .toZonedDateTimeISO(Temporal.Now.timeZoneId())
      .toPlainDate()
      .toPlainYearMonth()
      .toString();

    let totals = months.get(month);

    if (!totals) {
      totals = {
        behavioralMinor: 0,
        discretionaryMinor: 0,
        fixedMinor: 0,
        month,
      };

      months.set(month, totals);
    }

    const amount = Math.abs(converted);
    const kind =
      tx.merchantKey === null ? undefined : kinds.get(tx.merchantKey);

    if (kind === "fixed") {
      totals.fixedMinor += amount;
    } else if (kind === "behavioral") {
      totals.behavioralMinor += amount;
    } else {
      totals.discretionaryMinor += amount;
    }
  }

  return [...months.values()].toSorted((a, b) =>
    a.month.localeCompare(b.month)
  );
};

const outgoingInWindow = async (
  userId: string,
  window: RecurrenceWindow
): Promise<RecurrenceTransaction[]> => {
  const accounts = await prisma.bankAccount.findMany({
    select: { id: true },
    where: cashFlowAccountsOf(userId),
  });

  if (accounts.length === 0) {
    return [];
  }

  const rows = await prisma.transaction.findMany({
    orderBy: { date: "asc" },
    select: {
      amount: true,
      category: true,
      counterpartyName: true,
      currency: true,
      date: true,
      merchantKey: true,
      originalAmount: true,
      originalCurrency: true,
      resolvedCategory: true,
    },
    where: {
      AND: [countedWholeWhere],
      accountId: { in: accounts.map((a) => a.id) },
      amount: { lt: 0 },
      date: {
        gte: dateFromInstant(window.from),
        lte: dateFromInstant(window.to),
      },
    },
  });

  return rows.map((row) => ({ ...row, date: instantFromDate(row.date) }));
};

export const detectRecurring = async (
  userId: string,
  window: RecurrenceWindow,
  converter: Converter,
  asOf: Temporal.Instant = Temporal.Now.instant()
): Promise<RecurringDetection> => {
  const transactions = await outgoingInWindow(userId, window);
  const expenses = recurringInWindow(transactions, window).map((expense) => ({
    ...expense,
    reportingAmountMinor: converter.convert(
      expense.typicalAmountMinor,
      expense.currency,
      plainDateOfInstant(asOf)
    ),
  }));

  let unconvertedCount = 0;
  const months = recurringMonthsInWindow(
    transactions,
    window,
    expenses,
    (tx) => {
      const amount = converter.amountOf({
        ...tx,
        date: plainDateOfInstant(tx.date),
      });

      if (amount === null) {
        unconvertedCount += 1;
      }

      return amount;
    }
  );

  return { expenses, months, unconvertedCount };
};

export const detectRecurringExpenses = async (
  userId: string,
  window: RecurrenceWindow,
  converter: Converter
): Promise<RecurringExpense[]> => {
  const detected = await detectRecurring(userId, window, converter);

  return detected.expenses;
};
