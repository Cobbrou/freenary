const MESSAGE =
  "Use numberFormat from @freenary/api/lib/number-format: it caches one Intl.NumberFormat per locale and options instead of rebuilding it on every call.";

const isIntlNumberFormat = (callee) =>
  callee.type === "MemberExpression" &&
  !callee.computed &&
  callee.object.type === "Identifier" &&
  callee.object.name === "Intl" &&
  callee.property.type === "Identifier" &&
  callee.property.name === "NumberFormat";

const noDirectIntlNumberFormat = {
  create(context) {
    return {
      CallExpression(node) {
        if (isIntlNumberFormat(node.callee)) {
          context.report({ messageId: "direct", node });
        }
      },
      NewExpression(node) {
        if (isIntlNumberFormat(node.callee)) {
          context.report({ messageId: "direct", node });
        }
      },
    };
  },
  meta: {
    messages: {
      direct: MESSAGE,
    },
    type: "problem",
  },
};

export default {
  meta: { name: "number-format" },
  rules: {
    "no-direct-intl-number-format": noDirectIntlNumberFormat,
  },
};
