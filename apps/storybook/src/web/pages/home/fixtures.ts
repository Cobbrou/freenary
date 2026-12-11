import type { MonthSankey } from "@/widgets/dashboard/model/outputs";

export const monthSankey: MonthSankey = {
  currency: "EUR",
  groups: [
    {
      categories: [
        { category: "rent-mortgage", value: 85_000 },
        { category: "groceries", value: 42_000 },
        { category: "restaurants", value: 18_500 },
        { category: "transport-travel", value: 9800 },
        { category: "shopping", value: 7200 },
      ],
      group: "spending",
      value: 162_500,
    },
    {
      categories: [{ category: "savings", value: 60_000 }],
      group: "investments",
      value: 60_000,
    },
  ],
  incomeNodes: [
    { name: "ACME SAS", value: 320_000 },
    { name: null, value: 12_000 },
  ],
  moneyLeft: 109_500,
  totalExpenses: 222_500,
  totalIncome: 332_000,
  unconvertedCount: 0,
};

export const emptySankey: MonthSankey = {
  ...monthSankey,
  groups: [],
  incomeNodes: [],
  moneyLeft: 0,
  totalExpenses: 0,
  totalIncome: 0,
};
