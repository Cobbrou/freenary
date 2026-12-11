import { describe, expect, test } from "bun:test";

import plugin from "./number-format.mjs";

const rule = plugin.rules["no-direct-intl-number-format"];

const intlNumberFormatCallee = {
  computed: false,
  object: { name: "Intl", type: "Identifier" },
  property: { name: "NumberFormat", type: "Identifier" },
  type: "MemberExpression",
};

const reportsFor = (visit, node) => {
  const reports = [];
  const visitor = rule.create({ report: (report) => reports.push(report) });

  visitor[visit](node);

  return reports;
};

describe("number-format/no-direct-intl-number-format", () => {
  test("reports new Intl.NumberFormat and a bare Intl.NumberFormat call", () => {
    expect(
      reportsFor("NewExpression", {
        callee: intlNumberFormatCallee,
        type: "NewExpression",
      })
    ).toHaveLength(1);
    expect(
      reportsFor("CallExpression", {
        callee: intlNumberFormatCallee,
        type: "CallExpression",
      })
    ).toHaveLength(1);
  });

  test("ignores other Intl classes, other objects and a local NumberFormat", () => {
    expect(
      reportsFor("NewExpression", {
        callee: {
          computed: false,
          object: { name: "Intl", type: "Identifier" },
          property: { name: "DateTimeFormat", type: "Identifier" },
          type: "MemberExpression",
        },
        type: "NewExpression",
      })
    ).toHaveLength(0);
    expect(
      reportsFor("NewExpression", {
        callee: {
          computed: false,
          object: { name: "Other", type: "Identifier" },
          property: { name: "NumberFormat", type: "Identifier" },
          type: "MemberExpression",
        },
        type: "NewExpression",
      })
    ).toHaveLength(0);
    expect(
      reportsFor("CallExpression", {
        callee: { name: "NumberFormat", type: "Identifier" },
        type: "CallExpression",
      })
    ).toHaveLength(0);
  });

  test("names the helper and its module in the message", () => {
    expect(rule.meta.messages.direct).toContain("numberFormat");
    expect(rule.meta.messages.direct).toContain(
      "@freenary/api/lib/number-format"
    );
  });
});
