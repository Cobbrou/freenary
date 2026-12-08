import path from "node:path";

const GETTERS_SETTERS = new Set([
  "getDate",
  "getDay",
  "getFullYear",
  "getHours",
  "getMonth",
  "setDate",
  "setFullYear",
  "setHours",
  "setMonth",
]);

const MESSAGE =
  "Bank dates are UTC calendar days. In apps/web, read them as Temporal.PlainDate with bankDayOf and do day math with the helpers in @/shared/lib/calendar-day (todayLocal, localDayOf, dayDelta) and Temporal.PlainDate methods. In packages/api, use the getUTC* getters or packages/api/src/lib/budget-month.ts.";

const relativeName = (context) =>
  path.relative(context.cwd, context.filename).replaceAll("\\", "/");

const allowance = (context) => {
  if (process.env.CALENDAR_DAY_BASELINE === "off") {
    return 0;
  }

  const [options] = context.options;

  return options?.baseline?.[relativeName(context)] ?? 0;
};

const noLocalCalendarMath = {
  create(context) {
    const violations = [];

    return {
      CallExpression(node) {
        const { callee } = node;

        if (
          callee.type === "MemberExpression" &&
          !callee.computed &&
          callee.property.type === "Identifier" &&
          GETTERS_SETTERS.has(callee.property.name)
        ) {
          violations.push(node);
        }
      },
      NewExpression(node) {
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "Date" &&
          node.arguments.length >= 2
        ) {
          violations.push(node);
        }
      },
      "Program:exit"(program) {
        const limit = allowance(context);

        if (violations.length > limit) {
          for (const node of violations) {
            context.report({ message: MESSAGE, node });
          }

          return;
        }

        if (violations.length < limit) {
          context.report({
            message: `Lower the baseline for ${relativeName(context)} to ${violations.length}.`,
            node: program,
          });
        }
      },
    };
  },
  meta: {
    schema: [
      {
        additionalProperties: false,
        properties: {
          baseline: {
            additionalProperties: { type: "number" },
            type: "object",
          },
        },
        type: "object",
      },
    ],
  },
};

const plugin = {
  meta: { name: "freenary" },
  rules: { "no-local-calendar-math": noLocalCalendarMath },
};

export default plugin;
