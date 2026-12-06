import { describe, expect, test } from "bun:test";

import {
  discardsError,
  isCheckedFile,
  planBaseline,
  rejectionHandler,
} from "./swallowed-rejection.mjs";

const identifier = (name) => ({ name, type: "Identifier" });

const member = (object, property) => ({
  computed: false,
  object: identifier(object),
  property: identifier(property),
  type: "MemberExpression",
});

const arrow = (params, body) => ({
  body,
  params,
  type: "ArrowFunctionExpression",
});

const call = (object, property, args) => ({
  arguments: args,
  callee: member(object, property),
  type: "CallExpression",
});

const literal = (value) => ({ type: "Literal", value });

const property = (key, value) => ({
  computed: false,
  key: identifier(key),
  type: "Property",
  value,
});

const objectExpression = (properties) => ({
  properties,
  type: "ObjectExpression",
});

const loggingHandler = arrow([identifier("error")], {
  body: [
    {
      expression: call("console", "warn", [identifier("error")]),
      type: "ExpressionStatement",
    },
  ],
  type: "BlockStatement",
});

describe("rejectionHandler + discardsError", () => {
  test("flags .then(Option.some, Option.none)", () => {
    const node = call("queued", "then", [
      member("Option", "some"),
      member("Option", "none"),
    ]);

    expect(discardsError(rejectionHandler(node))).toBe(true);
  });

  test("flags .catch(Option.none)", () => {
    const node = call("queued", "catch", [member("Option", "none")]);

    expect(discardsError(rejectionHandler(node))).toBe(true);
  });

  test("flags .then(fn, Option.none)", () => {
    const node = call("queued", "then", [
      identifier("detect"),
      member("Option", "none"),
    ]);

    expect(discardsError(rejectionHandler(node))).toBe(true);
  });

  test("flags Effect.match({ onFailure: () => 0 })", () => {
    const node = call("Effect", "match", [
      objectExpression([
        property("onFailure", arrow([], literal(0))),
        property("onSuccess", arrow([], literal(1))),
      ]),
    ]);

    expect(discardsError(rejectionHandler(node))).toBe(true);
  });

  test("does not flag a handler that logs its error", () => {
    const node = call("queued", "catch", [loggingHandler]);

    expect(discardsError(rejectionHandler(node))).toBe(false);
  });

  test("does not flag a single-argument then", () => {
    const node = call("queued", "then", [identifier("onFulfilled")]);

    expect(rejectionHandler(node)).toBeUndefined();
  });
});

describe("planBaseline", () => {
  test("passes when the count equals the baseline", () => {
    expect(planBaseline(2, 2)).toBe("within");
  });

  test("reports when the count exceeds the baseline", () => {
    expect(planBaseline(3, 2)).toBe("report");
  });

  test("asks to lower the baseline when the count shrinks", () => {
    expect(planBaseline(0, 1)).toBe("stale");
  });
});

describe("isCheckedFile", () => {
  test("checks package and app sources but not tests or declarations", () => {
    expect(isCheckedFile("/repo/packages/api/src/lib/sync.ts")).toBe(true);
    expect(isCheckedFile("/repo/apps/web/src/model/use-flow.ts")).toBe(true);
    expect(isCheckedFile("/repo/packages/api/src/lib/sync.test.ts")).toBe(
      false
    );

    expect(isCheckedFile("/repo/packages/api/src/lib/sync.d.ts")).toBe(false);
    expect(isCheckedFile("/repo/scripts/dev.ts")).toBe(false);
  });
});
