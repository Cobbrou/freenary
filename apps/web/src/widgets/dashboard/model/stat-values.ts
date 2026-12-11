import type { BudgetMonthRule } from "@freenary/api/lib/budget-month";
import { numberFormat } from "@freenary/api/lib/number-format";
import type { Temporal } from "temporal-polyfill";

import type { RecurringData } from "@/entities/recurring";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { instantOf } from "@/shared/lib/date-boundary";
import { formatCurrency } from "@/shared/lib/format-currency";
import type { UnconvertedSubject } from "@/shared/ui/unconverted-note";

import type { CaptionTone } from "../ui/widget-card";
import { availableToSpend, spendingPace } from "./finance";
import type { CashFlow } from "./finance";
import type { Overview } from "./outputs";

export interface StatValue {
  caption: string;
  tone: CaptionTone;
  unconverted?: Partial<Record<UnconvertedSubject, number>>;
  value: string;
}

const SHARE_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: 0,
  style: "percent",
};

const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
};

const incomingOf = ({ periods }: CashFlow): number =>
  periods.reduce((total, period) => total + period.incoming, 0);

const outgoingOf = ({ periods }: CashFlow): number =>
  periods.reduce((total, period) => total + period.outgoing, 0);

export const spentStat = (
  [now, before]: [CashFlow, CashFlow],
  today: Temporal.PlainDate,
  rule: BudgetMonthRule
): StatValue => {
  const pace = spendingPace(now.periods, before.periods, today, rule);
  const difference = pace.currentToDateMinor - pace.previousToDateMinor;
  const amount = formatCurrency(Math.abs(difference), now.currency);
  const caption =
    difference > 0
      ? m.home_spent_more({ amount })
      : m.home_spent_less({ amount });

  return {
    caption: difference === 0 ? m.home_spent_same() : caption,
    tone: difference > 0 ? "negative" : "positive",
    unconverted: { transactions: now.unconvertedCount },
    value: formatCurrency(pace.monthTotalMinor, now.currency),
  };
};

export const incomeStat = ([now, before]: [CashFlow, CashFlow]): StatValue => ({
  caption: m.widget_stat_income_caption({
    amount: formatCurrency(incomingOf(before), before.currency),
  }),
  tone: "neutral",
  unconverted: { transactions: now.unconvertedCount },
  value: formatCurrency(incomingOf(now), now.currency),
});

export const savedStat = (now: CashFlow): StatValue => {
  const incoming = incomingOf(now);
  const savedMinor = incoming - outgoingOf(now);

  if (savedMinor < 0) {
    return {
      caption: m.widget_stat_saved_short({
        amount: formatCurrency(-savedMinor, now.currency),
      }),
      tone: "negative",
      unconverted: { transactions: now.unconvertedCount },
      value: formatCurrency(savedMinor, now.currency),
    };
  }

  return {
    caption:
      incoming > 0
        ? m.widget_stat_saved_share({
            share: numberFormat(getLocale(), SHARE_FORMAT).format(
              savedMinor / incoming
            ),
          })
        : m.widget_stat_saved_no_income(),
    tone: "positive",
    unconverted: { transactions: now.unconvertedCount },
    value: formatCurrency(savedMinor, now.currency),
  };
};

export const availableStat = (
  recurring: RecurringData,
  today: Temporal.PlainDate,
  rule: BudgetMonthRule
): StatValue | null => {
  const available = availableToSpend(recurring, today, rule);

  if (available === null) {
    return null;
  }

  const date = available.monthEnd.toLocaleString(getLocale(), DAY_FORMAT);

  return {
    caption: m.widget_stat_available_caption({
      count: available.billCount,
      date,
    }),
    tone: available.availableMinor < 0 ? "negative" : "neutral",
    unconverted: {
      balances: recurring.unconvertedBalanceCount,
      payments: available.unconvertedBillCount,
    },
    value: formatCurrency(available.availableMinor, recurring.currency),
  };
};

export const currentAccountsStat = ({
  currentAccounts,
}: Overview): StatValue | null =>
  currentAccounts.balanceMinor === null
    ? null
    : {
        caption: currentAccounts.balancesAt
          ? m.home_balance_updated({
              date: instantOf(currentAccounts.balancesAt).toLocaleString(
                getLocale(),
                DAY_FORMAT
              ),
            })
          : "",
        tone: "neutral",
        unconverted: {
          balances: currentAccounts.unconvertedBalanceCount,
        },
        value: formatCurrency(
          currentAccounts.balanceMinor,
          currentAccounts.currency
        ),
      };

export const netWorthStat = ({
  accounts,
  currency,
  netWorth,
}: Overview): StatValue | null =>
  netWorth.netWorthMinor === null
    ? null
    : {
        caption:
          netWorth.liabilitiesMinor > 0
            ? m.home_net_worth_assets_and_debts({
                assets: formatCurrency(netWorth.assetsMinor, currency),
                debts: formatCurrency(netWorth.liabilitiesMinor, currency),
              })
            : m.widget_stat_net_worth_caption({ count: accounts.length }),
        tone: "neutral",
        unconverted: { accounts: netWorth.unconvertedAccountCount },
        value: formatCurrency(netWorth.netWorthMinor, currency),
      };
