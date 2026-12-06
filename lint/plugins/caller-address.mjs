const FORWARDED_HEADERS = new Set([
  "cf-connecting-ip",
  "forwarded",
  "true-client-ip",
  "x-forwarded-for",
  "x-real-ip",
]);

const LOOKUP_METHODS = new Set(["get", "getAll", "has"]);

const MESSAGE =
  "Resolve the caller with resolveCallerAddress or replaceForwardedForWithCaller from @freenary/env/caller-address: a forwarded header is client-controlled unless the peer is a trusted proxy.";

const noHandReadForwardedHeader = {
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node;

        if (
          callee.type !== "MemberExpression" ||
          callee.computed ||
          callee.property.type !== "Identifier" ||
          !LOOKUP_METHODS.has(callee.property.name)
        ) {
          return;
        }

        const [first] = node.arguments;

        if (
          first?.type !== "Literal" ||
          typeof first.value !== "string" ||
          !FORWARDED_HEADERS.has(first.value.toLowerCase())
        ) {
          return;
        }

        context.report({ messageId: "handRead", node });
      },
    };
  },
  meta: {
    messages: {
      handRead: MESSAGE,
    },
    type: "problem",
  },
};

export default {
  meta: { name: "caller-address" },
  rules: {
    "no-hand-read-forwarded-header": noHandReadForwardedHeader,
  },
};
