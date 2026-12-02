import { describe, expect, it } from "bun:test";

import { SPENDING_CATEGORIES } from "@freenary/api/lib/taxonomy";

import { m } from "@/paraglide/messages.js";

import {
  foldIncomeSources,
  MAX_CATEGORY_NODES,
  selectionOfNodeId,
  toCashFlowSankey,
} from "./cash-flow-sankey";

const incomeColumn = (incomeNodes: { name: string | null; value: number }[]) =>
  toCashFlowSankey({
    groups: [],
    incomeNodes,
    moneyLeft: 0,
    totalIncome: 0,
  }).columns[0];

describe("toCashFlowSankey", () => {
  it("labels the unnamed income bucket from the message catalog", () => {
    const [bucket] = incomeColumn([{ name: null, value: 100 }]);

    expect(bucket?.label).toBe(m.category_other_income());
  });

  it("keeps a counterparty named like the bucket as its own node", () => {
    const nodes = incomeColumn([
      { name: null, value: 100 },
      { name: "Other Income", value: 50 },
    ]);

    expect(nodes.map((node) => node.label)).toEqual([
      m.category_other_income(),
      "Other Income",
    ]);

    expect(new Set(nodes.map((node) => node.id)).size).toBe(2);
  });
});

const spending = (values: number[]) => ({
  categories: values.map((value, index) => ({
    category: SPENDING_CATEGORIES[index] ?? "groceries",
    value,
  })),
  group: "spending" as const,
  value: values.reduce((sum, value) => sum + value, 0),
});

describe("toCashFlowSankey with many categories", () => {
  it("folds the smallest categories of a group into one node", () => {
    const values = [90, 80, 70, 60, 50, 40, 30, 20, 10, 5];
    const flow = toCashFlowSankey({
      groups: [spending(values)],
      incomeNodes: [],
      moneyLeft: 0,
      totalIncome: 0,
    });

    const categories = flow.columns[2] ?? [];
    const rest = categories.at(-1);

    expect(categories).toHaveLength(MAX_CATEGORY_NODES + 1);
    expect(rest?.value).toBe(20 + 10 + 5);
    expect(selectionOfNodeId(rest?.id ?? "")).toEqual({
      group: "spending",
      kind: "group",
    });
  });

  it("keeps a single extra category as its own node", () => {
    const values = [90, 80, 70, 60, 50, 40, 30, 20];
    const flow = toCashFlowSankey({
      groups: [spending(values)],
      incomeNodes: [],
      moneyLeft: 0,
      totalIncome: 0,
    });

    expect(flow.columns[2]).toHaveLength(values.length);
  });
});

describe("foldIncomeSources", () => {
  it("keeps the largest payers and folds the rest into other income", () => {
    const sources = [
      { name: "A", value: 10 },
      { name: "B", value: 500 },
      { name: "C", value: 400 },
      { name: "D", value: 300 },
      { name: "E", value: 200 },
      { name: null, value: 5 },
    ];

    expect(foldIncomeSources(sources)).toEqual([
      { name: "B", value: 500 },
      { name: "C", value: 400 },
      { name: "D", value: 300 },
      { name: "E", value: 200 },
      { name: null, value: 15 },
    ]);
  });

  it("leaves a short list alone", () => {
    const sources = [
      { name: "A", value: 10 },
      { name: null, value: 5 },
    ];

    expect(foldIncomeSources(sources)).toBe(sources);
  });
});
