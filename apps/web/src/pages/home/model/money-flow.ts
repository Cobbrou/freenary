import type {
  CategoryGroup,
  SpendingCategory,
} from "@freenary/api/lib/taxonomy";

import { categoryChartColor, categoryLabel } from "@/entities/category";
import { m } from "@/paraglide/messages.js";
import { CHART_COLOR_VARS } from "@/shared/lib/chart-colors";
import { apportion } from "@/shared/lib/sankey";
import type { SankeyFlow, SankeyNode } from "@/shared/lib/sankey";

export interface MoneyFlowData {
  groups: {
    categories: { category: SpendingCategory; value: number }[];
    group: CategoryGroup;
    value: number;
  }[];
  incomeNodes: { name: string | null; value: number }[];
  moneyLeft: number;
  totalIncome: number;
}

const CATEGORIES_SHOWN = 4;

const SAVING_GROUPS: ReadonlySet<CategoryGroup> = new Set([
  "investments",
  "transfers",
]);

export const moneyFlowOf = ({
  groups,
  incomeNodes,
  moneyLeft,
}: MoneyFlowData): SankeyFlow => {
  const spending = groups
    .filter((group) => !SAVING_GROUPS.has(group.group))
    .flatMap((group) => group.categories)
    .toSorted((a, b) => b.value - a.value);

  const savedMinor = groups
    .filter((group) => SAVING_GROUPS.has(group.group))
    .reduce((sum, group) => sum + group.value, 0);

  const otherMinor = spending
    .slice(CATEGORIES_SHOWN)
    .reduce((sum, category) => sum + category.value, 0);

  const targets: SankeyNode[] = [
    ...spending.slice(0, CATEGORIES_SHOWN).map((category) => ({
      color: categoryChartColor(category.category),
      id: `category:${category.category}`,
      label: categoryLabel(category.category),
      value: category.value,
    })),
    {
      color: CHART_COLOR_VARS.grey,
      id: "other",
      label: m.home_flow_other(),
      value: otherMinor,
    },
    {
      color: CHART_COLOR_VARS.blue,
      id: "saved",
      label: m.home_flow_saved(),
      value: savedMinor,
    },
    {
      color: CHART_COLOR_VARS.grey,
      id: "left",
      label: m.home_flow_left(),
      value: moneyLeft,
    },
  ].filter((node) => node.value > 0);

  const incomeMinor = incomeNodes.reduce((sum, node) => sum + node.value, 0);
  const outMinor = targets.reduce((sum, node) => sum + node.value, 0);
  const sources: SankeyNode[] = [
    ...incomeNodes.map((node, index) => ({
      color: CHART_COLOR_VARS.green,
      id: `income:${index}`,
      label: node.name ?? m.category_other_income(),
      value: node.value,
    })),
    {
      color: CHART_COLOR_VARS.grey,
      id: "balance",
      label: m.home_flow_from_balance(),
      value: outMinor - incomeMinor,
    },
  ].filter((node) => node.value > 0);

  return {
    columns: [sources, targets],
    links: apportion(sources, targets),
  };
};
