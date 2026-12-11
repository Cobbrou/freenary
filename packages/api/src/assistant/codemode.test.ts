import { describe, expect, it } from "bun:test";

import { Effect, Result } from "effect";
import { z } from "zod";

import { dateFromIsoString, plainDateFromUtcDate } from "../lib/temporal";
import {
  CODEMODE_LIMITS,
  assistantToolsWithCodemode,
  codemodeDeclarations,
  codemodeToolDefinition,
  runCodemodeScript,
} from "./codemode";
import type { CodemodeToolCall } from "./codemode";
import type { CodemodeLimits } from "./codemode-protocol";
import {
  CODEMODE_TOOL_NAME,
  assistantJsonTools,
  assistantToolDefinitions,
} from "./tools";
import type { AssistantToolApi } from "./tools";

const ACCOUNTS = {
  accounts: [],
  currency: "EUR",
  firstTransactionDate: dateFromIsoString("2026-01-01T00:00:00.000Z"),
  hasAccounts: true,
  lastTransactionDate: dateFromIsoString("2026-03-31T00:00:00.000Z"),
};

const periodSchema = z.object({ from: z.date(), to: z.date() });

const dayOf = (date: Parameters<typeof plainDateFromUtcDate>[0]) =>
  plainDateFromUtcDate(date).toString();

const spendingFrom = (from: string) => ({
  categories: [
    {
      amount: from === "2026-02-01" ? 25_000 : 10_000,
      category: "groceries" as const,
    },
  ],
  currency: "EUR",
  unconvertedCount: 0,
});

const recordingApi = () => {
  const periods: string[] = [];

  const api: AssistantToolApi = {
    budget: {
      getAccounts: () => Promise.resolve(ACCOUNTS),
      getBudgetVsActual: () => Promise.reject(new Error("not used")),
      getCashFlow: () => Promise.reject(new Error("not used")),
      getFixedVsVariable: () => Promise.reject(new Error("not used")),
      getRecurringExpenses: () => Promise.reject(new Error("not used")),
      getSpendingBreakdown: (input) => {
        const { from, to } = periodSchema.parse(input);

        periods.push(`${dayOf(from)}..${dayOf(to)}`);

        return Promise.resolve(spendingFrom(dayOf(from)));
      },
      getTransactions: () => Promise.reject(new Error("not used")),
    },
    dashboards: {
      create: (input) =>
        Promise.resolve({ dashboardId: "dash_1", title: input.title }),
      update: () => Promise.reject(new Error("not used")),
    },
  };

  return { api, periods };
};

const echo: CodemodeToolCall = (name, inputJson) =>
  Promise.resolve(JSON.stringify({ input: JSON.parse(inputJson), name }));

const refused: CodemodeToolCall = () =>
  Promise.reject(new Error("from: Invalid ISO date"));

const hanging: CodemodeToolCall = () => Promise.withResolvers<string>().promise;

const run = (
  script: string,
  call: CodemodeToolCall = echo,
  limits: CodemodeLimits = CODEMODE_LIMITS
) =>
  Effect.runPromise(
    Effect.result(runCodemodeScript(script, ["echo"], call, limits))
  );

const failureOf = async (
  script: string,
  call: CodemodeToolCall = echo,
  limits: CodemodeLimits = CODEMODE_LIMITS
): Promise<string> => {
  const outcome = await run(script, call, limits);

  return Result.isFailure(outcome) ? outcome.failure.message : "succeeded";
};

const SHORT_TIMEOUT = { ...CODEMODE_LIMITS, timeoutMs: 200 };

const KILLED_BEFORE_INTERRUPT = {
  ...CODEMODE_LIMITS,
  killAfterMs: 1000,
  timeoutMs: 60_000,
};

const FEW_TOOL_CALLS = { ...CODEMODE_LIMITS, toolCalls: 3 };

const LONG_TIMEOUT = { ...CODEMODE_LIMITS, timeoutMs: 60_000 };

const echoAll = (count: number) =>
  `const rows = await Promise.all(Array.from({ length: ${count} }, () => freenary.echo({})));
   return rows.length;`;

describe("codemodeDeclarations", () => {
  const declarations = codemodeDeclarations(
    assistantToolDefinitions(recordingApi().api)
  );

  it("declares every assistant tool as an async method", () => {
    const declared = [
      ...declarations.matchAll(/^ {2}(?<name>\w+)\(input\??: /gmu),
    ].map((match) => match.groups?.name);

    expect(declared).toEqual(
      Object.keys(assistantToolDefinitions(recordingApi().api))
    );
  });

  it("types each input from the tool's schema", () => {
    expect(declarations).toContain(
      "  get_cash_flow(input: {\n    /**\n     * inclusive first day, YYYY-MM-DD\n     */\n    from: string;"
    );

    expect(declarations).toContain(
      'aggregation?: "total" | "average" | "median";'
    );

    expect(declarations).toContain("get_accounts_overview(input?: {})");
  });
});

describe("runCodemodeScript", () => {
  it("returns the script's value and its logs", async () => {
    const outcome = await run(
      `console.log("checking", { n: 1 });
       const first = await freenary.echo({ a: 1 });
       const second = await freenary.echo();
       return [first, second];`
    );

    expect(Result.getOrThrow(outcome)).toEqual({
      logs: ['checking {"n":1}'],
      result: [
        { input: { a: 1 }, name: "echo" },
        { input: {}, name: "echo" },
      ],
    });
  });

  it("returns the message of an error the script throws", async () => {
    expect(await failureOf(`throw new Error("boom");`)).toBe("Error: boom");
  });

  it("turns a failed tool call into an error the script can catch", async () => {
    expect(await failureOf("await freenary.echo({});", refused)).toBe(
      "Error: from: Invalid ISO date"
    );

    expect(
      await run(
        `try { await freenary.echo({}); } catch (error) { return error.message; }`,
        refused
      )
    ).toEqual(Result.succeed({ logs: [], result: "from: Invalid ISO date" }));
  });

  it("reports a syntax error", async () => {
    expect(await failureOf("return (")).toStartWith("SyntaxError:");
  });

  it("gives the script no host globals", async () => {
    const outcome = await run(
      `return [
         typeof process, typeof fetch, typeof require, typeof Bun,
         typeof globalThis.__call, typeof globalThis.__log,
         typeof setTimeout, typeof XMLHttpRequest, typeof WebAssembly,
         typeof std, typeof os, typeof Deno,
       ];`
    );

    expect(Result.isSuccess(outcome)).toBe(true);
    expect(Result.isSuccess(outcome) && outcome.success.result).toEqual(
      Array.from({ length: 12 }, () => "undefined")
    );
  });

  it("stops a script that never ends", async () => {
    expect(await failureOf("while (true) {}", echo, SHORT_TIMEOUT)).toBe(
      "The script ran longer than 200ms and was stopped."
    );
  });

  it("kills a script the interrupt handler does not stop, while the event loop keeps running", async () => {
    let ticks = 0;
    const ticking = setInterval(() => {
      ticks += 1;
    }, 10);

    expect(
      await failureOf("while (true) {}", echo, KILLED_BEFORE_INTERRUPT)
    ).toBe("The script ran longer than 1m and was stopped.");

    clearInterval(ticking);

    expect(ticks).toBeGreaterThan(10);
  });

  it("stops a script that waits forever on a tool call", async () => {
    expect(
      await failureOf("await freenary.echo({});", hanging, SHORT_TIMEOUT)
    ).toBe("The script ran longer than 200ms and was stopped.");
  });

  it("stops a script that allocates without bound", async () => {
    expect(
      await failureOf(
        `const kept = []; while (true) kept.push("x".repeat(10000));`
      )
    ).toBe("The script used more than 32 MB of memory and was stopped.");
  });

  it("refuses tool calls beyond the limit", async () => {
    let served = 0;
    const counted: CodemodeToolCall = (name, inputJson, signal) => {
      served += 1;

      return echo(name, inputJson, signal);
    };

    expect(
      await failureOf(
        "for (let i = 0; i < 10; i += 1) await freenary.echo({});",
        counted,
        FEW_TOOL_CALLS
      )
    ).toBe("Error: A script may call at most 3 tools; call 4 was refused.");

    expect(served).toBe(3);
  });

  it("refuses the calls of a Promise.all beyond the limit", async () => {
    let served = 0;
    const counted: CodemodeToolCall = (name, inputJson, signal) => {
      served += 1;

      return echo(name, inputJson, signal);
    };

    expect(await run(echoAll(3), counted, FEW_TOOL_CALLS)).toEqual(
      Result.succeed({ logs: [], result: 3 })
    );

    served = 0;

    expect(await failureOf(echoAll(4), counted, FEW_TOOL_CALLS)).toBe(
      "Error: A script may call at most 3 tools; call 4 was refused."
    );

    expect(served).toBe(3);
  });

  it.each([24, 48])(
    "fails at once when a %d MB tool result does not fit in the sandbox",
    async (megabytes) => {
      const huge: CodemodeToolCall = () =>
        Promise.resolve(JSON.stringify("x".repeat(megabytes * 1024 * 1024)));

      expect(
        await failureOf(
          "return (await freenary.echo({})).length;",
          huge,
          LONG_TIMEOUT
        )
      ).toBe("The script used more than 32 MB of memory and was stopped.");
    }
  );

  it("interrupts the tool calls still running when the script stops", async () => {
    const signals: AbortSignal[] = [];
    const held: CodemodeToolCall = (_name, _inputJson, signal) => {
      signals.push(signal);

      return hanging(_name, _inputJson, signal);
    };

    expect(await failureOf(echoAll(2), held, SHORT_TIMEOUT)).toBe(
      "The script ran longer than 200ms and was stopped."
    );

    expect(signals.map((signal) => signal.aborted)).toEqual([true, true]);
  });

  it("refuses a tool call input or a returned value that is too long", async () => {
    expect(await failureOf(`await freenary.echo("x".repeat(1_000_000));`)).toBe(
      "Error: The input of a tool call may hold at most 1000000 characters."
    );

    expect(await failureOf(`return "x".repeat(1_000_000);`)).toBe(
      "The script returned more than 1000000 characters of JSON."
    );
  });

  it("refuses a returned value that is not JSON", async () => {
    expect(await failureOf(`JSON.stringify = () => "{"; return 1;`)).toBe(
      "The script returned a value that is not JSON."
    );
  });
});

describe("codemodeToolDefinition", () => {
  it("chains tool calls through the tools' own execution", async () => {
    const { api, periods } = recordingApi();
    const codemode = codemodeToolDefinition(
      assistantJsonTools(assistantToolDefinitions(api))
    );

    const output = await codemode.execute({
      script: `const { currency } = await freenary.get_accounts_overview();
        const totals = [];
        for (const [from, to] of [["2026-01-01", "2026-01-31"], ["2026-02-01", "2026-02-28"], ["2026-03-01", "2026-03-31"]]) {
          const { categories } = await freenary.get_spending_by_group({ from, to });
          totals.push(categories.find((row) => row.category === "groceries").total);
        }
        return { currency, totals };`,
    });

    expect(output).toEqual({
      logs: [],
      result: { currency: "EUR", totals: ["100.00", "250.00", "100.00"] },
    });

    expect(periods).toEqual([
      "2026-01-01..2026-01-31",
      "2026-02-01..2026-02-28",
      "2026-03-01..2026-03-31",
    ]);
  });

  it("validates each call with the tool's schema before running it", async () => {
    const { api, periods } = recordingApi();
    const codemode = codemodeToolDefinition(
      assistantJsonTools(assistantToolDefinitions(api))
    );

    await expect(
      codemode.execute({
        script: `return await freenary.get_spending_by_group({ from: "soon", to: "2026-01-31" });`,
      })
    ).rejects.toThrow(/from/u);

    expect(periods).toEqual([]);
  });

  it("asks before every tool call, and stops when refused", async () => {
    const { api } = recordingApi();
    let claimed = 0;
    const codemode = codemodeToolDefinition(
      assistantJsonTools(assistantToolDefinitions(api)),
      {
        beforeToolCall: () => {
          claimed += 1;

          return claimed > 2
            ? Promise.reject(new Error("rate limited"))
            : Promise.resolve();
        },
      }
    );

    await expect(
      codemode.execute({
        script:
          "for (let i = 0; i < 5; i += 1) await freenary.get_accounts_overview();",
      })
    ).rejects.toThrow("Error: rate limited");

    expect(claimed).toBe(3);
  });

  it("starts no tool call once the script has stopped", async () => {
    const { api } = recordingApi();
    const gate = Promise.withResolvers<undefined>();
    let claimed = 0;
    let started = 0;

    const counting: AssistantToolApi = {
      ...api,
      budget: {
        ...api.budget,
        getAccounts: (input) => {
          started += 1;

          return api.budget.getAccounts(input);
        },
      },
    };

    const codemode = codemodeToolDefinition(
      assistantJsonTools(assistantToolDefinitions(counting)),
      {
        beforeToolCall: () => {
          claimed += 1;

          return gate.promise;
        },
        limits: SHORT_TIMEOUT,
      }
    );

    await expect(
      codemode.execute({
        script: `freenary.get_accounts_overview();
          freenary.get_accounts_overview();
          await new Promise(() => {});`,
      })
    ).rejects.toThrow("The script ran longer than 200ms and was stopped.");

    gate.resolve();
    await gate.promise;

    expect(claimed).toBe(2);
    expect(started).toBe(0);
  });

  it("exposes the assistant tools and nothing else", async () => {
    const { api } = recordingApi();
    const codemode = codemodeToolDefinition(
      assistantJsonTools(assistantToolDefinitions(api))
    );

    await expect(
      codemode.execute({ script: "return Object.keys(freenary);" })
    ).resolves.toEqual({
      logs: [],
      result: Object.keys(assistantToolDefinitions(api)),
    });
  });
});

describe("assistantToolsWithCodemode", () => {
  it("adds the Codemode tool next to the assistant tools", () => {
    const { api } = recordingApi();

    expect(Object.keys(assistantToolsWithCodemode(api))).toEqual([
      ...Object.keys(assistantToolDefinitions(api)),
      CODEMODE_TOOL_NAME,
    ]);
  });
});
