import { describe, expect, test } from "bun:test";

import plugin from "./safe-storage.mjs";

const rule = plugin.rules["no-raw-web-storage"];

const run = (build) => {
  const reports = [];
  const visitor = rule.create({ report: (report) => reports.push(report) });

  build(visitor);

  return reports;
};

const identifier = (name) => ({ name, type: "Identifier" });

const bareReference = (name) =>
  run((visitor) => {
    visitor.Identifier(identifier(name));
  });

const memberProperty = (name) =>
  run((visitor) => {
    const node = identifier(name);

    node.parent = {
      computed: false,
      object: identifier("caches"),
      property: node,
      type: "MemberExpression",
    };

    visitor.Identifier(node);
  });

const objectKey = (name) =>
  run((visitor) => {
    const node = identifier(name);

    node.parent = {
      computed: false,
      key: node,
      type: "Property",
      value: identifier("x"),
    };

    visitor.Identifier(node);
  });

const hostMember = (host, name, computed = false) =>
  run((visitor) => {
    visitor.MemberExpression({
      computed,
      object: identifier(host),
      property: computed ? { type: "Literal", value: name } : identifier(name),
      type: "MemberExpression",
    });
  });

describe("safe-storage/no-raw-web-storage", () => {
  test("reports a bare reference to a Web Storage global", () => {
    expect(bareReference("localStorage")).toHaveLength(1);
    expect(bareReference("sessionStorage")).toHaveLength(1);
    expect(rule.meta.messages.rawWebStorage).toContain(
      "@/shared/lib/safe-storage"
    );
  });

  test("reports host-object access to a Web Storage global", () => {
    expect(hostMember("window", "localStorage")).toHaveLength(1);
    expect(hostMember("globalThis", "sessionStorage")).toHaveLength(1);
    expect(hostMember("self", "localStorage")).toHaveLength(1);
    expect(hostMember("window", "localStorage", true)).toHaveLength(1);
  });

  test("leaves unrelated identifiers and members alone", () => {
    expect(bareReference("caches")).toHaveLength(0);
    expect(memberProperty("localStorage")).toHaveLength(0);
    expect(objectKey("localStorage")).toHaveLength(0);
    expect(hostMember("document", "cookie")).toHaveLength(0);
    expect(hostMember("window", "crypto")).toHaveLength(0);
  });
});
