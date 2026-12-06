import { relative } from "node:path";
import process from "node:process";

const SOURCE_EXTENSION = /\.[cm]?[jt]sx?$/u;
const DECLARATION_FILE = /\.d\.[cm]?ts$/u;
const TEST_NAME = /\.test\.[cm]?[jt]sx?$/u;
const DISCARDING_PROPERTIES = new Set(["empty", "none"]);
const WALK_SKIPPED_KEYS = new Set(["end", "loc", "parent", "range", "start"]);

const MESSAGE =
  "This drops the error. Log it (console.warn / evlog), rethrow it, or map it to a typed error; if dropping is intended, disable this line with a reason.";

export const isCheckedFile = (filename) => {
  const path = filename.replaceAll("\\", "/");

  return (
    SOURCE_EXTENSION.test(path) &&
    !DECLARATION_FILE.test(path) &&
    !TEST_NAME.test(path) &&
    (path.includes("/apps/") || path.includes("/packages/"))
  );
};

const referencesName = (node, name) => {
  if (node === null || typeof node !== "object") {
    return false;
  }

  if (Array.isArray(node)) {
    return node.some((child) => referencesName(child, name));
  }

  if (typeof node.type !== "string") {
    return false;
  }

  if (node.type === "Identifier" && node.name === name) {
    return true;
  }

  return Object.keys(node).some(
    (key) => !WALK_SKIPPED_KEYS.has(key) && referencesName(node[key], name)
  );
};

export const discardsError = (handler) => {
  if (!handler) {
    return false;
  }

  if (
    handler.type === "ArrowFunctionExpression" ||
    handler.type === "FunctionExpression"
  ) {
    const [first, ...rest] = handler.params;

    if (first === undefined) {
      return true;
    }

    return (
      rest.length === 0 &&
      first.type === "Identifier" &&
      !referencesName(handler.body, first.name)
    );
  }

  return (
    handler.type === "MemberExpression" &&
    !handler.computed &&
    handler.property.type === "Identifier" &&
    DISCARDING_PROPERTIES.has(handler.property.name)
  );
};

const onFailureValue = (node) => {
  const [options] = node.arguments;

  if (!options || options.type !== "ObjectExpression") {
    return;
  }

  const property = options.properties.find(
    (candidate) =>
      candidate.type === "Property" &&
      !candidate.computed &&
      ((candidate.key.type === "Identifier" &&
        candidate.key.name === "onFailure") ||
        (candidate.key.type === "Literal" &&
          candidate.key.value === "onFailure"))
  );

  return property?.value;
};

export const rejectionHandler = (node) => {
  const { callee } = node;

  if (
    callee.type !== "MemberExpression" ||
    callee.computed ||
    callee.property.type !== "Identifier"
  ) {
    return;
  }

  switch (callee.property.name) {
    case "catch": {
      return node.arguments[0];
    }
    case "then": {
      return node.arguments[1];
    }
    case "match":
    case "matchEffect": {
      return onFailureValue(node);
    }
    default: {
      return;
    }
  }
};

export const planBaseline = (count, allowed) => {
  if (count < allowed) {
    return "stale";
  }

  if (count === allowed) {
    return "within";
  }

  return "report";
};

const rule = {
  create(context) {
    if (!isCheckedFile(context.physicalFilename)) {
      return {};
    }

    const path = relative(context.cwd, context.physicalFilename).replaceAll(
      "\\",
      "/"
    );

    const configured = context.options[0]?.baseline?.[path] ?? 0;
    const allowed = process.env.SWALLOWED_REJECTION_REGEN ? 0 : configured;
    const violations = [];

    return {
      CallExpression(node) {
        const handler = rejectionHandler(node);

        if (discardsError(handler)) {
          violations.push(handler);
        }
      },
      "Program:exit"(program) {
        const plan = planBaseline(violations.length, allowed);

        if (plan === "within") {
          return;
        }

        if (plan === "stale") {
          context.report({
            data: { count: String(violations.length), path },
            messageId: "stale",
            node: program,
          });

          return;
        }

        for (const node of violations) {
          context.report({ messageId: "swallowed", node });
        }
      },
    };
  },
  meta: {
    messages: {
      stale: "Lower the baseline for {{path}} to {{count}}.",
      swallowed: MESSAGE,
    },
    schema: [
      {
        additionalProperties: false,
        properties: {
          baseline: {
            additionalProperties: { minimum: 0, type: "integer" },
            type: "object",
          },
        },
        type: "object",
      },
    ],
    type: "problem",
  },
};

const plugin = {
  meta: { name: "freenary-catch" },
  rules: { "no-swallowed-rejection": rule },
};

export default plugin;
