import type { PortfolioAccount } from "@/entities/account";

export type HeroTone = "budget" | "cash" | "invest" | "neutral" | "savings";

export type AccountKind = "cash" | "invest" | "savings";

const KIND_BY_TYPE = {
  BROKERAGE: "invest",
  CARD: "cash",
  CEL: "savings",
  CHECKING: "cash",
  CROWDLENDING: "invest",
  EMPLOYEE_SAVINGS: "invest",
  LDDS: "savings",
  LEP: "savings",
  LIFE_INSURANCE: "invest",
  LIVRET_A: "savings",
  LOAN: "cash",
  PEA: "invest",
  PEL: "savings",
  REAL_ESTATE: "invest",
  RETIREMENT: "invest",
  SAVINGS: "savings",
  TERM_DEPOSIT: "savings",
  UNKNOWN: "cash",
} satisfies Record<PortfolioAccount["type"], AccountKind>;

export const accountKindOf = (account: PortfolioAccount): AccountKind =>
  KIND_BY_TYPE[account.type];

export const heroToneOf = (account: PortfolioAccount): HeroTone =>
  account.excluded ? "neutral" : accountKindOf(account);

export const HERO_TONE_CLASS = {
  budget: "from-hero-budget-from to-hero-budget-to",
  cash: "from-hero-cash-from to-hero-cash-to",
  invest: "from-hero-invest-from to-hero-invest-to",
  neutral: "from-hero-neutral-from to-hero-neutral-to",
  savings: "from-hero-savings-from to-hero-savings-to",
} satisfies Record<HeroTone, string>;

export const reportingBalanceOf = (
  account: PortfolioAccount,
  reportingCurrency: string
): number | null => {
  if (account.balances.length > 0) {
    let total = 0;

    for (const held of account.balances) {
      if (held.convertedBalanceMinor === null) {
        return null;
      }

      total += held.convertedBalanceMinor;
    }

    return total;
  }

  return account.currency === reportingCurrency ? account.balanceMinor : null;
};

export interface BudgetTotals {
  plannedMinor: number;
  spentMinor: number;
}

export const budgetTotalsOf = (
  lines: { actual: number; planned: number }[]
): BudgetTotals | null => {
  const planned = lines.filter((line) => line.planned > 0);

  if (planned.length === 0) {
    return null;
  }

  return {
    plannedMinor: planned.reduce((sum, line) => sum + line.planned, 0),
    spentMinor: planned.reduce((sum, line) => sum + line.actual, 0),
  };
};
