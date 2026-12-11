export const months = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];

export const monthlyCashFlow = [
  {
    date: new Date(2025, 9, 1),
    income: 3200,
    month: "Oct",
    savings: 640,
    spending: 2410,
  },
  {
    date: new Date(2025, 10, 1),
    income: 3200,
    month: "Nov",
    savings: 520,
    spending: 2580,
  },
  {
    date: new Date(2025, 11, 1),
    income: 3650,
    month: "Dec",
    savings: 310,
    spending: 3120,
  },
  {
    date: new Date(2026, 0, 1),
    income: 3200,
    month: "Jan",
    savings: 880,
    spending: 2190,
  },
  {
    date: new Date(2026, 1, 1),
    income: 3200,
    month: "Feb",
    savings: 760,
    spending: 2300,
  },
  {
    date: new Date(2026, 2, 1),
    income: 3400,
    month: "Mar",
    savings: 1060,
    spending: 2140,
  },
];

export const spendingByCategory = [
  { color: "#3b82f6", label: "Rent", value: 850 },
  { color: "#22c55e", label: "Groceries", value: 412 },
  { color: "#f97316", label: "Transport", value: 182 },
  { color: "#ec4899", label: "Restaurants", value: 146 },
  { color: "#a855f7", label: "Subscriptions", value: 64 },
];

export const budgetProgress = [
  { color: "#22c55e", label: "Groceries", maxValue: 450, value: 412 },
  { color: "#f97316", label: "Transport", maxValue: 150, value: 182 },
  { color: "#ec4899", label: "Restaurants", maxValue: 200, value: 146 },
];
