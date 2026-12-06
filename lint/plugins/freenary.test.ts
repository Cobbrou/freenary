import { describe, expect, test } from "bun:test";

import plugin from "./freenary.mjs";

const rule = plugin.rules["no-local-calendar-math"];

const getterCall = (name: string) => ({
  arguments: [],
  callee: {
    computed: false,
    property: { name, type: "Identifier" },
    type: "MemberExpression",
  },
  type: "CallExpression",
});

const newDate = (argCount: number) => ({
  arguments: Array.from({ length: argCount }, () => ({
    type: "Literal",
    value: 0,
  })),
  callee: { name: "Date", type: "Identifier" },
  type: "NewExpression",
});

const run = (options: {
  baseline: Record<string, number>;
  filename: string;
  nodes: (ReturnType<typeof getterCall> | ReturnType<typeof newDate>)[];
}) => {
  const reports: { message: string }[] = [];
  const context = {
    cwd: "/repo",
    filename: options.filename,
    options: [{ baseline: options.baseline }],
    report: (diagnostic: { message: string }) => reports.push(diagnostic),
  };

  const visitor = rule.create(context);

  for (const node of options.nodes) {
    if (node.type === "CallExpression") {
      visitor.CallExpression(node);
    } else {
      visitor.NewExpression(node);
    }
  }

  visitor["Program:exit"]({ body: [], type: "Program" });

  return reports;
};

describe("freenary/no-local-calendar-math", () => {
  test("reports a new local-time getter in a file without a baseline", () => {
    const reports = run({
      baseline: {},
      filename: "/repo/apps/web/src/new-file.ts",
      nodes: [getterCall("getDate")],
    });

    expect(reports).toHaveLength(1);
    expect(reports[0]?.message).toContain("@/shared/lib/calendar-day");
    expect(reports[0]?.message).toContain("budget-month.ts");
  });

  test("stays silent when the count equals the baseline", () => {
    const reports = run({
      baseline: { "apps/web/src/at-baseline.ts": 1 },
      filename: "/repo/apps/web/src/at-baseline.ts",
      nodes: [getterCall("getDate")],
    });

    expect(reports).toHaveLength(0);
  });

  test("reports every violation when the count exceeds the baseline", () => {
    const reports = run({
      baseline: { "apps/web/src/over.ts": 1 },
      filename: "/repo/apps/web/src/over.ts",
      nodes: [getterCall("getDate"), getterCall("setMonth")],
    });

    expect(reports).toHaveLength(2);
  });

  test("asks to lower the baseline when the count drops below it", () => {
    const reports = run({
      baseline: { "apps/web/src/shrunk.ts": 2 },
      filename: "/repo/apps/web/src/shrunk.ts",
      nodes: [getterCall("getDate")],
    });

    expect(reports).toHaveLength(1);
    expect(reports[0]?.message).toBe(
      "Lower the baseline for apps/web/src/shrunk.ts to 1."
    );
  });

  test("flags multi-argument Date construction but not the single-argument form", () => {
    const multi = run({
      baseline: {},
      filename: "/repo/apps/web/src/ctor.ts",
      nodes: [newDate(3)],
    });

    expect(multi).toHaveLength(1);

    const single = run({
      baseline: {},
      filename: "/repo/apps/web/src/ctor.ts",
      nodes: [newDate(1)],
    });

    expect(single).toHaveLength(0);
  });
});
