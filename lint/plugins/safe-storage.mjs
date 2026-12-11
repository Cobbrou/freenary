const STORAGE_GLOBALS = new Set(["localStorage", "sessionStorage"]);
const HOST_OBJECTS = new Set(["globalThis", "self", "window"]);

const MESSAGE =
  "Use safeLocalStorage / safeSessionStorage from @/shared/lib/safe-storage: raw Web Storage throws SecurityError when the browser blocks storage.";

const memberPropertyName = (node) => {
  if (node.computed) {
    return node.property.type === "Literal" &&
      typeof node.property.value === "string"
      ? node.property.value
      : undefined;
  }

  return node.property.type === "Identifier" ? node.property.name : undefined;
};

const isMemberPropertyPosition = (node) => {
  const { parent } = node;

  return (
    parent?.type === "MemberExpression" &&
    !parent.computed &&
    parent.property === node
  );
};

const isObjectKeyPosition = (node) => {
  const { parent } = node;

  return parent?.type === "Property" && !parent.computed && parent.key === node;
};

const noRawWebStorage = {
  create(context) {
    return {
      Identifier(node) {
        if (
          !STORAGE_GLOBALS.has(node.name) ||
          isMemberPropertyPosition(node) ||
          isObjectKeyPosition(node)
        ) {
          return;
        }

        context.report({ messageId: "rawWebStorage", node });
      },
      MemberExpression(node) {
        if (
          node.object.type !== "Identifier" ||
          !HOST_OBJECTS.has(node.object.name)
        ) {
          return;
        }

        const property = memberPropertyName(node);

        if (property !== undefined && STORAGE_GLOBALS.has(property)) {
          context.report({ messageId: "rawWebStorage", node });
        }
      },
    };
  },
  meta: {
    messages: {
      rawWebStorage: MESSAGE,
    },
    type: "problem",
  },
};

export default {
  meta: { name: "safe-storage" },
  rules: {
    "no-raw-web-storage": noRawWebStorage,
  },
};
