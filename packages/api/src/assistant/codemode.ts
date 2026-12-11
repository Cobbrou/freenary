import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Tool } from "ai";
import { tool } from "ai";
import type { Subprocess } from "bun";
import {
  Data,
  Deferred,
  Duration,
  Effect,
  FiberSet,
  Option,
  Predicate,
  Semaphore,
} from "effect";
import { z } from "zod";

import {
  API_GLOBAL,
  sandboxOutboundSchema,
  timeoutReason,
} from "./codemode-protocol";
import type {
  CallOutcome,
  CodemodeLimits,
  JsonValue,
  SandboxInbound,
  SandboxToolCall,
} from "./codemode-protocol";
import {
  CODEMODE_TOOL_NAME,
  assistantToolDefinitions,
  assistantJsonTools,
  assistantTools,
} from "./tools";
import type {
  AssistantToolApi,
  AssistantToolContext,
  AssistantToolDefinition,
  JsonTool,
} from "./tools";

export const CODEMODE_LIMITS: CodemodeLimits = {
  killAfterMs: 12_000,
  memoryBytes: 32 * 1024 * 1024,
  timeoutMs: 10_000,
  toolCalls: 50,
};

const MAX_SCRIPT_CHARS = 20_000;

type DescribedTool = Pick<JsonTool, "description" | "inputSchema">;

type CodemodeToolDescriptions = Readonly<Record<string, DescribedTool>>;

export type CodemodeToolCall = (
  name: string,
  inputJson: string,
  signal: AbortSignal
) => Promise<string>;

export interface CodemodeOutput {
  readonly logs: string[];
  readonly result: JsonValue;
}

export class CodemodeScriptFailed extends Data.TaggedError(
  "CodemodeScriptFailed"
)<{
  readonly logs: readonly string[];
  readonly reason: string;
}> {
  override get message(): string {
    return this.logs.length === 0
      ? this.reason
      : [this.reason, "", "Logs:", ...this.logs].join("\n");
  }
}

type JsonSchemaNode = z.core.JSONSchema._JSONSchema;

const PRIMITIVE_TYPES: Record<string, string> = {
  boolean: "boolean",
  integer: "number",
  null: "null",
  number: "number",
  string: "string",
};

const docComment = (lines: readonly string[], indent: string): string[] =>
  lines.length === 0
    ? []
    : [
        `${indent}/**`,
        ...lines.map((line) => `${indent} * ${line.replaceAll("*/", "* /")}`),
        `${indent} */`,
      ];

const propertyNotes = (schema: JsonSchemaNode): string[] => {
  if (Predicate.isBoolean(schema)) {
    return [];
  }

  return [
    ...(schema.description === undefined ? [] : [schema.description]),
    ...(schema.default === undefined
      ? []
      : [`Defaults to ${JSON.stringify(schema.default)}.`]),
  ];
};

const typeScriptOf = (schema: JsonSchemaNode, indent: string): string => {
  if (Predicate.isBoolean(schema)) {
    return "unknown";
  }

  if (schema.const !== undefined) {
    return JSON.stringify(schema.const);
  }

  if (schema.enum !== undefined) {
    return schema.enum.map((member) => JSON.stringify(member)).join(" | ");
  }

  const variants = schema.oneOf ?? schema.anyOf;

  if (variants !== undefined) {
    return variants
      .map((member) => {
        const note = Predicate.isBoolean(member)
          ? undefined
          : member.description;

        const heading = note === undefined ? "" : `/* ${note} */ `;

        return `\n${indent}  | ${heading}${typeScriptOf(member, `${indent}    `)}`;
      })
      .join("");
  }

  if (schema.type === "array") {
    const { items } = schema;

    return items === undefined || Array.isArray(items)
      ? "unknown[]"
      : `Array<${typeScriptOf(items, indent)}>`;
  }

  if (schema.type !== "object") {
    return Predicate.isString(schema.type)
      ? (PRIMITIVE_TYPES[schema.type] ?? "unknown")
      : "unknown";
  }

  const properties = Object.entries(schema.properties ?? {});

  if (properties.length === 0) {
    return "{}";
  }

  const required = schema.required ?? [];
  const inner = `${indent}  `;

  return [
    "{",
    ...properties.flatMap(([name, property]) => [
      ...docComment(propertyNotes(property), inner),
      `${inner}${name}${required.includes(name) ? "" : "?"}: ${typeScriptOf(property, inner)};`,
    ]),
    `${indent}}`,
  ].join("\n");
};

const methodDeclaration = (
  name: string,
  definition: DescribedTool
): string[] => {
  const schema = z.toJSONSchema(definition.inputSchema, {
    io: "input",
    unrepresentable: "any",
  });

  const optional = (schema.required ?? []).length === 0 ? "?" : "";

  return [
    ...docComment([definition.description], "  "),
    `  ${name}(input${optional}: ${typeScriptOf(schema, "  ")}): Promise<any>;`,
  ];
};

export const codemodeDeclarations = (
  definitions: CodemodeToolDescriptions
): string =>
  [
    `declare const ${API_GLOBAL}: {`,
    ...Object.entries(definitions).flatMap(([name, definition]) =>
      methodDeclaration(name, definition)
    ),
    "};",
    "",
    "declare const console: {",
    "  log(...values: unknown[]): void;",
    "};",
  ].join("\n");

const EXAMPLE_SCRIPT = [
  `const { currency } = await ${API_GLOBAL}.get_accounts_overview();`,
  `const months = [["2026-01-01", "2026-01-31"], ["2026-02-01", "2026-02-28"]];`,
  "const totals = [];",
  "for (const [from, to] of months) {",
  `  const { categories } = await ${API_GLOBAL}.get_spending_by_group({ from, to });`,
  `  const groceries = categories.find((row) => row.category === "groceries");`,
  `  totals.push({ from, total: groceries?.total ?? "0" });`,
  "}",
  "return { currency, totals };",
].join("\n");

export const codemodeDescription = (
  definitions: CodemodeToolDescriptions
): string =>
  [
    `Run a JavaScript script that calls Freenary's tools as async functions on the \`${API_GLOBAL}\` object, and get back only the value it returns. Prefer it to calling the tools one by one when an answer needs several calls, a loop, filtering or arithmetic over their results.`,
    "The script is the body of an async function: await each call and return a JSON-serialisable value. Each call validates its input like the direct tool does and resolves to the same JSON as the direct tool's result; a call with invalid input throws. console.log output comes back with the result.",
    `The script runs in a sandbox without network, file system, environment variables or process access. It is stopped after ${Duration.format(Duration.millis(CODEMODE_LIMITS.timeoutMs))}, ${CODEMODE_LIMITS.memoryBytes / 1024 / 1024} MB of memory or ${CODEMODE_LIMITS.toolCalls} tool calls.`,
    "",
    "API:",
    "```ts",
    codemodeDeclarations(definitions),
    "```",
    "",
    "Example:",
    "```js",
    EXAMPLE_SCRIPT,
    "```",
  ].join("\n");

export const codemodeInputSchema = z.object({
  script: z
    .string()
    .min(1)
    .max(MAX_SCRIPT_CHARS)
    .describe(
      "the body of an async JavaScript function; await the API calls and return the answer"
    ),
});

const MAX_CONCURRENT_SANDBOXES = 4;

const sandboxPermits = Semaphore.makeUnsafe(MAX_CONCURRENT_SANDBOXES);

const SANDBOX_PATH = fileURLToPath(import.meta.resolve("./codemode-sandbox"));

const SANDBOX_STOPPED = "The script's sandbox stopped unexpectedly.";

const answerToolCall = (
  sandbox: Subprocess,
  call: CodemodeToolCall,
  { id, inputJson, name }: SandboxToolCall
) =>
  Effect.tryPromise({
    catch: (cause) => (cause instanceof Error ? cause.message : String(cause)),
    try: (signal) => call(name, inputJson, signal),
  }).pipe(
    Effect.match({
      onFailure: (message): CallOutcome => ({ kind: "threw", message }),
      onSuccess: (json): CallOutcome => ({ json, kind: "returned" }),
    }),
    Effect.flatMap((outcome) =>
      Effect.sync(() =>
        sandbox.send({ id, kind: "answer", outcome } satisfies SandboxInbound)
      )
    )
  );

export const runCodemodeScript = (
  script: string,
  names: readonly string[],
  call: CodemodeToolCall,
  limits: CodemodeLimits = CODEMODE_LIMITS
) =>
  Effect.scoped(
    Effect.gen(function* runInOwnProcess() {
      const finished = Deferred.makeUnsafe<
        CodemodeOutput,
        CodemodeScriptFailed
      >();

      const stop = (reason: string, logs: readonly string[] = []) =>
        Deferred.doneUnsafe(
          finished,
          Effect.fail(new CodemodeScriptFailed({ logs, reason }))
        );

      const runToolCall = yield* FiberSet.makeRuntime();

      const sandbox = yield* Effect.acquireRelease(
        Effect.sync(() =>
          Bun.spawn([process.execPath, "--no-env-file", SANDBOX_PATH], {
            cwd: path.dirname(SANDBOX_PATH),
            env: {},
            ipc: (received, sender) => {
              const message = sandboxOutboundSchema.safeParse(received).data;

              if (message?.kind === "call") {
                runToolCall(answerToolCall(sender, call, message));
              } else if (message?.kind === "succeeded") {
                Deferred.doneUnsafe(
                  finished,
                  Effect.succeed({ logs: message.logs, result: message.result })
                );
              } else {
                stop(message?.reason ?? SANDBOX_STOPPED, message?.logs);
              }
            },
            onExit: () => {
              stop(SANDBOX_STOPPED);
            },
            serialization: "json",
            stdio: ["ignore", "ignore", "inherit"],
          })
        ),
        (running) => Effect.sync(() => running.kill("SIGKILL"))
      );

      sandbox.send({
        kind: "run",
        limits,
        names: [...names],
        script,
      } satisfies SandboxInbound);

      const outcome = yield* Deferred.await(finished).pipe(
        Effect.timeoutOption(Duration.millis(limits.killAfterMs))
      );

      return Option.isSome(outcome)
        ? outcome.value
        : yield* new CodemodeScriptFailed({
            logs: [],
            reason: timeoutReason(limits),
          });
    })
  ).pipe(Semaphore.withPermit(sandboxPermits));

export interface CodemodeToolOptions {
  readonly beforeToolCall?: () => Promise<void>;
  readonly limits?: CodemodeLimits;
}

export const codemodeToolDefinition = (
  tools: Readonly<Record<string, JsonTool>>,
  { beforeToolCall, limits = CODEMODE_LIMITS }: CodemodeToolOptions = {}
): AssistantToolDefinition<typeof codemodeInputSchema, CodemodeOutput> => {
  const call: CodemodeToolCall = async (name, inputJson, signal) => {
    const called = Object.hasOwn(tools, name) ? tools[name] : undefined;

    if (called === undefined) {
      throw new Error(`${API_GLOBAL}.${name} is not a tool`);
    }

    await beforeToolCall?.();
    signal.throwIfAborted();

    return called.call(z.json().parse(JSON.parse(inputJson)));
  };

  return {
    description: codemodeDescription(tools),
    execute: ({ script }) =>
      Effect.runPromise(
        runCodemodeScript(script, Object.keys(tools), call, limits).pipe(
          Effect.mapError((failed) => new Error(failed.message))
        )
      ),
    inputSchema: codemodeInputSchema,
  };
};

export const assistantToolsWithCodemode = (
  api: AssistantToolApi,
  context: AssistantToolContext = {},
  options: CodemodeToolOptions = {}
) =>
  ({
    ...assistantTools(api, context),
    [CODEMODE_TOOL_NAME]: tool(
      codemodeToolDefinition(
        assistantJsonTools(assistantToolDefinitions(api, context)),
        options
      )
    ),
  }) satisfies Record<string, Tool>;
