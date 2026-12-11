import type { AppRouter } from "@freenary/api/routers/index";
import type { InferRouterOutputs } from "@orpc/server";

type Outputs = InferRouterOutputs<AppRouter>;

export type Overview = Outputs["portfolio"]["getOverview"];

export type BalanceHistory = Outputs["portfolio"]["getBalanceHistory"];

export type MonthBudget = Outputs["budget"]["getBudgetVsActual"];

export type MonthCashFlow = Outputs["budget"]["getCashFlow"];

export type MonthSankey = Outputs["budget"]["getSankeyData"];

export type Recurring = Outputs["budget"]["getRecurring"];

export type SpendingBreakdown = Outputs["budget"]["getSpendingBreakdown"];

export type SpendingByWeek = Outputs["budget"]["getSpendingByWeek"];

export type WidgetTransactions = Outputs["budget"]["getTransactions"];
