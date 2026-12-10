import { Temporal } from "temporal-polyfill";

import type { Converter } from "../fx/converter";
import { accountTypeRule, signedBalanceOf } from "./account-types";
import { balancesOf } from "./accounts-summary";
import type { HeldBalance } from "./accounts-summary";

export interface HistoryAccount {
  balanceMinor: number | null;
  balances?: readonly HeldBalance[];
  currency: string | null;
  id: string;
  isManual?: boolean;
  type: string;
}

export interface HistoryTransaction {
  accountId: string;
  amount: number;
  currency: string;
  date: Temporal.PlainDate;
}

export interface HistorySnapshot {
  accountId: string;
  balanceMinor: number;
  currency: string;
  day: Temporal.PlainDate;
}

export interface BalancePoint {
  balanceMinor: number;
  date: string;
}

interface Ledger {
  balanceNow: number;
  currency: string;
  sign: number;
  snapshots: { day: Temporal.PlainDate; signed: number }[] | null;
}

const ledgerKey = (accountId: string, currency: string) =>
  `${accountId}\u001F${currency}`;

export const monthEndsBefore = (
  today: Temporal.PlainDate,
  months: number
): Temporal.PlainDate[] =>
  Array.from({ length: months }, (_, index) => {
    const month = today.toPlainYearMonth().subtract({ months: months - index });

    return month.toPlainDate({ day: month.daysInMonth });
  });

const ledgersOf = (
  accounts: readonly HistoryAccount[],
  snapshots: readonly HistorySnapshot[] = []
) => {
  const ledgers = new Map<string, Ledger>();

  for (const account of accounts) {
    const { holdsPositions } = accountTypeRule(account.type);

    for (const held of balancesOf(account)) {
      const signed = signedBalanceOf(account.type, held.balanceMinor);

      ledgers.set(ledgerKey(account.id, held.currency), {
        balanceNow: signed,
        currency: held.currency,
        sign: account.isManual || signed === held.balanceMinor ? 1 : -1,
        snapshots: holdsPositions ? [] : null,
      });
    }
  }

  for (const snapshot of snapshots) {
    const ledger = ledgers.get(
      ledgerKey(snapshot.accountId, snapshot.currency)
    );

    ledger?.snapshots?.push({
      day: snapshot.day,
      signed: ledger.sign * snapshot.balanceMinor,
    });
  }

  return ledgers;
};

const ledgerBalanceAt = (
  ledger: Ledger,
  date: Temporal.PlainDate,
  rewind: boolean
) => {
  if (!(rewind && ledger.snapshots)) {
    return ledger.balanceNow;
  }

  let latest: { day: Temporal.PlainDate; signed: number } | undefined;

  for (const snapshot of ledger.snapshots) {
    if (
      Temporal.PlainDate.compare(snapshot.day, date) <= 0 &&
      (!latest || Temporal.PlainDate.compare(snapshot.day, latest.day) > 0)
    ) {
      latest = snapshot;
    }
  }

  return latest?.signed ?? 0;
};

export const balanceHistory = (
  accounts: readonly HistoryAccount[],
  transactions: readonly HistoryTransaction[],
  snapshots: readonly HistorySnapshot[],
  converter: Converter,
  today: Temporal.PlainDate,
  months: number
): BalancePoint[] | null => {
  const ledgers = ledgersOf(accounts, snapshots);

  if (ledgers.size === 0) {
    return null;
  }

  const pointAt = (date: Temporal.PlainDate, rewind: boolean): BalancePoint => {
    const byCurrency = new Map<string, number>();

    for (const ledger of ledgers.values()) {
      byCurrency.set(
        ledger.currency,
        (byCurrency.get(ledger.currency) ?? 0) +
          ledgerBalanceAt(ledger, date, rewind)
      );
    }

    for (const transaction of transactions) {
      const ledger = ledgers.get(
        ledgerKey(transaction.accountId, transaction.currency)
      );

      if (
        rewind &&
        ledger &&
        !ledger.snapshots &&
        Temporal.PlainDate.compare(transaction.date, date) > 0
      ) {
        byCurrency.set(
          ledger.currency,
          (byCurrency.get(ledger.currency) ?? 0) -
            ledger.sign * transaction.amount
        );
      }
    }

    let balanceMinor = 0;

    for (const [currency, nativeMinor] of byCurrency) {
      balanceMinor += converter.convert(nativeMinor, currency, date) ?? 0;
    }

    return { balanceMinor, date: date.toString() };
  };

  return [
    ...monthEndsBefore(today, months).map((monthEnd) =>
      pointAt(monthEnd, true)
    ),
    pointAt(today, false),
  ];
};

export const unconvertedHistoryCurrencies = (
  accounts: readonly HistoryAccount[],
  converter: Converter,
  today: Temporal.PlainDate
): string[] => {
  const currencies = new Set<string>();

  for (const ledger of ledgersOf(accounts).values()) {
    if (converter.convert(1, ledger.currency, today) === null) {
      currencies.add(ledger.currency);
    }
  }

  return [...currencies].toSorted();
};
