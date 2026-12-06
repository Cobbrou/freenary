import { describe, expect, test } from "bun:test";

import plugin from "./caller-address.mjs";

const rule = plugin.rules["no-hand-read-forwarded-header"];

const reportsFor = (method, header) => {
  const reports = [];
  const visitor = rule.create({ report: (report) => reports.push(report) });

  visitor.CallExpression({
    arguments: [{ type: "Literal", value: header }],
    callee: {
      computed: false,
      object: { name: "headers", type: "Identifier" },
      property: { name: method, type: "Identifier" },
      type: "MemberExpression",
    },
    type: "CallExpression",
  });

  return reports;
};

describe("caller-address/no-hand-read-forwarded-header", () => {
  test("reports a hand read of a forwarded header, whatever its case", () => {
    expect(reportsFor("get", "x-forwarded-for")).toHaveLength(1);
    expect(reportsFor("get", "X-Real-IP")).toHaveLength(1);
    expect(reportsFor("has", "Forwarded")).toHaveLength(1);
    expect(
      plugin.rules["no-hand-read-forwarded-header"].meta.messages.handRead
    ).toContain("@freenary/env/caller-address");
  });

  test("leaves writes and other headers alone", () => {
    expect(reportsFor("set", "x-forwarded-for")).toHaveLength(0);
    expect(reportsFor("get", "cookie")).toHaveLength(0);
  });
});
