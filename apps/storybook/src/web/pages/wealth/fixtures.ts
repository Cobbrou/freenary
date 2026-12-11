import { overview } from "#src/web/widgets/dashboard/fixtures";
import type { WealthHolding } from "@/pages/wealth/ui/holdings-table";
import type { Holdings } from "@/pages/wealth/ui/wealth-page-view";
import type { Overview } from "@/widgets/dashboard/model/outputs";

const valuedAt = new Date(2026, 11, 10);

export const holdings: WealthHolding[] = [
  {
    accountId: "pea",
    code: "FR0011871128",
    convertedValuationMinor: 1_284_000,
    currency: "EUR",
    id: "msci-world",
    label: "Amundi MSCI World",
    quantity: "24.5",
    unitCost: "448.12",
    unrealisedGainMinor: 186_100,
    valuationMinor: 1_284_000,
    valuedAt,
  },
  {
    accountId: "brokerage",
    code: "US0378331005",
    convertedValuationMinor: 391_500,
    currency: "USD",
    id: "apple",
    label: "Apple Inc.",
    quantity: "18",
    unitCost: "201.40",
    unrealisedGainMinor: 63_220,
    valuationMinor: 425_700,
    valuedAt,
  },
  {
    accountId: "brokerage",
    code: null,
    convertedValuationMinor: 98_000,
    currency: "EUR",
    id: "bond",
    label: "Obligation EDF 2031",
    quantity: "1",
    unitCost: null,
    unrealisedGainMinor: -2000,
    valuationMinor: 98_000,
    valuedAt,
  },
];

export const holdingsList: Holdings = {
  currency: "EUR",
  holdings,
  ratesAsOf: null,
};

type OverviewAccount = Overview["accounts"][number];

const [checking] = overview.accounts;

const invested: OverviewAccount[] = checking
  ? [
      {
        ...checking,
        balanceMinor: 1_284_000,
        bankName: "PEA",
        id: "pea",
        name: "PEA",
        type: "PEA",
      },
      {
        ...checking,
        balanceMinor: 489_700,
        bankName: "Compte-titres",
        id: "brokerage",
        institutionName: "Trade Republic",
        name: "Compte-titres",
        type: "BROKERAGE",
      },
    ]
  : [];

export const investedOverview: Overview = {
  ...overview,
  accounts: [...overview.accounts, ...invested],
  netWorth: {
    ...overview.netWorth,
    assetClasses: [
      ...overview.netWorth.assetClasses,
      { amountMinor: 1_773_700, assetClass: "investments" },
    ],
    assetsMinor: 3_262_010,
    netWorthMinor: 3_220_720,
  },
};
