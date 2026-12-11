import type { ComponentProps } from "react";

import preview from "#.storybook/preview";
import { AccountBalance } from "@/entities/account/ui/account-balance";

type Account = ComponentProps<typeof AccountBalance>["account"];

const checking: Account = {
  balanceMinor: 248_310,
  balances: [],
  bankName: "Compte courant",
  currency: "EUR",
  customName: null,
  excluded: false,
  exclusionReason: null,
  id: "checking",
  institutionName: "Boursorama",
  isManual: false,
  name: "Compte courant",
  type: "CHECKING",
};

const multiCurrency: Account = {
  ...checking,
  balances: [
    { balanceMinor: 120_000, convertedBalanceMinor: 120_000, currency: "EUR" },
    { balanceMinor: 50_000, convertedBalanceMinor: 46_120, currency: "USD" },
  ],
};

const meta = preview.meta({
  args: { account: checking, reportingCurrency: "EUR" },
  component: AccountBalance,
  title: "App/Entities/Account/Account balance",
});

export const OneCurrency = meta.story({});

export const SeveralCurrencies = meta.story({
  args: { account: multiCurrency },
});

export const SeveralCurrenciesInline = meta.story({
  args: { account: multiCurrency, layout: "inline" },
});

export const MissingRate = meta.story({
  args: {
    account: {
      ...checking,
      balances: [
        {
          balanceMinor: 120_000,
          convertedBalanceMinor: 120_000,
          currency: "EUR",
        },
        { balanceMinor: 900_000, convertedBalanceMinor: null, currency: "CHF" },
      ],
    },
  },
});

export const NoBalance = meta.story({
  args: { account: { ...checking, balanceMinor: null, currency: null } },
});
