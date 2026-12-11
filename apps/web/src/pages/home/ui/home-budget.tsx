import type { Temporal } from "temporal-polyfill";

import { useMonthBudget } from "@/widgets/dashboard";

import { HomeBudgetView } from "./home-budget-view";

export const HomeBudget = ({ today }: { today: Temporal.PlainDate }) => (
  <HomeBudgetView query={useMonthBudget(today).query} />
);
