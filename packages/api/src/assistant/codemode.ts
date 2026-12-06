import { readFile } from "node:fs/promises";

import variant from "@jitl/quickjs-wasmfile-release-sync";
import type { Tool } from "ai";
import { tool } from "ai";
import {
  Data,
  Deferred,
  Duration,
  Effect,
  FiberSet,
  Option,
  Predicate,
  Result,
  Semaphore,
} from "effect";
import type {
  QuickJSContext,
  QuickJSDeferredPromise,
  QuickJSHandle,
  QuickJSRuntime,
} from "quickjs-emscripten-core";
import {
  newQuickJSWASMModuleFromVariant,
  newVariant,
  shouldInterruptAfterDeadline,
} from "quickjs-emscripten-core";
import { z } from "zod";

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
  memoryBytes: 32 * 1024 * 1024,
  timeoutMs: 10_000,
  toolCalls: 50,
};

export interface CodemodeLimits {
  readonly memoryBytes: number;
  readonly timeoutMs: number;
  readonly toolCalls: number;
}

const MAX_SCRIPT_CHARS = 20_000;

const MAX_LOG_CHARS = 10_000;

const API_GLOBAL = "freenary";

type DescribedTool = Pick<JsonTool, "description" | "inputSchema">;

type CodemodeToolDescriptions = Readonly<Record<string, DescribedTool>>;

type JsonValue = z.core.util.JSONType;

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

interface Sandbox {
  readonly context: QuickJSContext;
  readonly crashed: Deferred.Deferred<never, string>;
  readonly deadline: number;
  readonly logs: string[];
  readonly pending: Set<QuickJSDeferredPromise>;
  readonly runtime: QuickJSRuntime;
  calls: number;
  closed: boolean;
  logChars: number;
}

type RunToolCall = (effect: Effect.Effect<void>) => void;

const WASM_PAGE_BYTES = 65_536;

const QUICKJS_INITIAL_PAGES = 256;

const WASM_MEMORY_HEADROOM_BYTES = 8 * 1024 * 1024;

const MAX_CONCURRENT_SANDBOXES = 4;

const sandboxPermits = Semaphore.makeUnsafe(MAX_CONCURRENT_SANDBOXES);

const QUICKJS_WASM_URL = new URL(
  "emscripten-module.wasm",
  import.meta.resolve("@jitl/quickjs-wasmfile-release-sync")
);

const quickJsWasmModule = Effect.runSync(
  Effect.cached(
    Effect.promise(async () =>
      WebAssembly.compile(await readFile(QUICKJS_WASM_URL))
    )
  )
);

const sandboxMemory = (limits: CodemodeLimits) => {
  const maximum = Math.ceil(
    (limits.memoryBytes + WASM_MEMORY_HEADROOM_BYTES) / WASM_PAGE_BYTES
  );

  return new WebAssembly.Memory({
    initial: Math.min(QUICKJS_INITIAL_PAGES, maximum),
    maximum,
  });
};

const openSandbox = (limits: CodemodeLimits) =>
  quickJsWasmModule.pipe(
    Effect.flatMap((wasmModule) =>
      Effect.promise(() =>
        newQuickJSWASMModuleFromVariant(
          newVariant(variant, {
            wasmMemory: sandboxMemory(limits),
            wasmModule,
          })
        )
      )
    ),
    Effect.map((quickJs): Sandbox => {
      const runtime = quickJs.newRuntime();
      const deadline = Date.now() + limits.timeoutMs;

      runtime.setMemoryLimit(limits.memoryBytes);
      runtime.setInterruptHandler(shouldInterruptAfterDeadline(deadline));

      return {
        calls: 0,
        closed: false,
        context: runtime.newContext(),
        crashed: Deferred.makeUnsafe<never, string>(),
        deadline,
        logChars: 0,
        logs: [],
        pending: new Set(),
        runtime,
      };
    })
  );

const closeSandbox = ({ context, pending, runtime }: Sandbox) =>
  Effect.try(() => {
    for (const deferred of pending) {
      deferred.dispose();
    }

    context.dispose();
    runtime.dispose();
  }).pipe(Effect.ignore);

const timeoutReason = (limits: CodemodeLimits) =>
  `The script ran longer than ${Duration.format(Duration.millis(limits.timeoutMs))} and was stopped.`;

const memoryReason = (limits: CodemodeLimits) =>
  `The script used more than ${limits.memoryBytes / 1024 / 1024} MB of memory and was stopped.`;

const thrownSchema = z
  .object({ message: z.unknown(), name: z.unknown() })
  .partial()
  .nullish();

const thrownReason = (
  sandbox: Sandbox,
  handle: QuickJSHandle,
  limits: CodemodeLimits
): string => {
  const thrown = z
    .json()
    .or(z.undefined())
    .safeParse(sandbox.context.dump(handle));

  handle.dispose();

  const dumped = thrownSchema.safeParse(thrown.data);

  if (!dumped.success) {
    return String(thrown.data);
  }

  if (dumped.data === null || dumped.data === undefined) {
    return `The script threw ${String(dumped.data)}.`;
  }

  const name = dumped.data.name === undefined ? "" : String(dumped.data.name);
  const message = String(dumped.data.message ?? "");

  if (name === "InternalError" && message === "interrupted") {
    return timeoutReason(limits);
  }

  if (name === "InternalError" && message === "out of memory") {
    return memoryReason(limits);
  }

  return name === "" ? message : `${name}: ${message}`;
};

const scriptFailure = (sandbox: Sandbox, reason: string) =>
  new CodemodeScriptFailed({ logs: [...sandbox.logs], reason });

type CallOutcome =
  | { readonly kind: "returned"; readonly json: string }
  | { readonly kind: "threw"; readonly message: string };

const crash = (sandbox: Sandbox, reason: string) => {
  Deferred.doneUnsafe(sandbox.crashed, Effect.fail(reason));
};

const crashOnHostFailure = (sandbox: Sandbox, limits: CodemodeLimits) =>
  Effect.orElseSucceed(() => crash(sandbox, memoryReason(limits)));

const drainJobs = (sandbox: Sandbox, limits: CodemodeLimits) =>
  Effect.try(() => {
    const drained = sandbox.runtime.executePendingJobs();

    if (drained.error) {
      crash(sandbox, thrownReason(sandbox, drained.error, limits));
    } else {
      drained.dispose();
    }
  }).pipe(crashOnHostFailure(sandbox, limits));

const resolveCall = (
  sandbox: Sandbox,
  deferred: QuickJSDeferredPromise,
  outcome: CallOutcome
) =>
  Effect.try(() => {
    const handle =
      outcome.kind === "returned"
        ? sandbox.context.newString(outcome.json)
        : sandbox.context.newError(outcome.message);

    if (outcome.kind === "returned") {
      deferred.resolve(handle);
    } else {
      deferred.reject(handle);
    }

    handle.dispose();
    deferred.dispose();
  });

const settle = (
  sandbox: Sandbox,
  deferred: QuickJSDeferredPromise,
  outcome: CallOutcome,
  limits: CodemodeLimits
) => {
  if (sandbox.closed || !deferred.alive) {
    return Effect.void;
  }

  sandbox.pending.delete(deferred);

  return resolveCall(sandbox, deferred, outcome).pipe(
    Effect.andThen(drainJobs(sandbox, limits)),
    crashOnHostFailure(sandbox, limits)
  );
};

const appendLog = (sandbox: Sandbox, line: string) => {
  if (sandbox.logChars >= MAX_LOG_CHARS) {
    return;
  }

  sandbox.logChars += line.length;
  sandbox.logs.push(
    sandbox.logChars < MAX_LOG_CHARS ? line : "[later logs left out]"
  );
};

const answerToolCall = Effect.fnUntraced(
  function* answerToolCall(
    sandbox: Sandbox,
    call: CodemodeToolCall,
    limits: CodemodeLimits,
    index: number,
    name: string,
    inputJson: string
  ) {
    if (sandbox.closed) {
      return yield* Effect.fail("The script has already finished.");
    }

    if (index > limits.toolCalls) {
      return yield* Effect.fail(
        `A script may call at most ${limits.toolCalls} tools; call ${index} was refused.`
      );
    }

    return yield* Effect.tryPromise({
      catch: (cause) =>
        cause instanceof Error ? cause.message : String(cause),
      try: (signal) => call(name, inputJson, signal),
    });
  },
  Effect.match({
    onFailure: (message): CallOutcome => ({ kind: "threw", message }),
    onSuccess: (json): CallOutcome => ({ json, kind: "returned" }),
  })
);

const installHostFunctions = (
  sandbox: Sandbox,
  runToolCall: RunToolCall,
  call: CodemodeToolCall,
  limits: CodemodeLimits
) => {
  const { context } = sandbox;

  const callHandle = context.newFunction("call", (nameHandle, inputHandle) => {
    const name = context.getString(nameHandle);
    const inputJson = context.getString(inputHandle);
    const deferred = context.newPromise();

    sandbox.pending.add(deferred);
    sandbox.calls += 1;

    runToolCall(
      Effect.yieldNow.pipe(
        Effect.andThen(
          answerToolCall(sandbox, call, limits, sandbox.calls, name, inputJson)
        ),
        Effect.flatMap((outcome) => settle(sandbox, deferred, outcome, limits))
      )
    );

    return deferred.handle;
  });

  const logHandle = context.newFunction("log", (lineHandle) => {
    appendLog(sandbox, context.getString(lineHandle));
  });

  context.setProp(context.global, "__call", callHandle);
  context.setProp(context.global, "__log", logHandle);
  callHandle.dispose();
  logHandle.dispose();
};

const bootstrapSource = (names: readonly string[]) =>
  `
"use strict";
(() => {
  const call = globalThis.__call;
  const log = globalThis.__log;
  delete globalThis.__call;
  delete globalThis.__log;
  const text = (value) => typeof value === "string" ? value : String(JSON.stringify(value));
  const method = (name) => async (input) =>
    JSON.parse(await call(name, JSON.stringify(input === undefined ? {} : input) ?? "null"));
  const api = {};
  for (const name of ${JSON.stringify(names)}) {
    api[name] = method(name);
  }
  const write = (...values) => log(values.map(text).join(" "));
  globalThis.${API_GLOBAL} = Object.freeze(api);
  globalThis.console = Object.freeze({ error: write, info: write, log: write, warn: write });
})();
`;

const scriptSource = (script: string) =>
  `(async () => {\n${script}\n})().then((value) => JSON.stringify(value === undefined ? null : value) ?? "null")`;

const evaluate = (sandbox: Sandbox, source: string, limits: CodemodeLimits) => {
  const evaluated = sandbox.context.evalCode(source, "script.js");

  return evaluated.error
    ? Result.fail(thrownReason(sandbox, evaluated.error, limits))
    : Result.succeed(evaluated.value);
};

const runInSandbox = Effect.fn("codemode.runInSandbox")(function* runInSandbox(
  sandbox: Sandbox,
  runToolCall: RunToolCall,
  script: string,
  names: readonly string[],
  call: CodemodeToolCall,
  limits: CodemodeLimits
) {
  installHostFunctions(sandbox, runToolCall, call, limits);

  const bootstrap = evaluate(sandbox, bootstrapSource(names), limits);

  if (Result.isFailure(bootstrap)) {
    return yield* scriptFailure(sandbox, bootstrap.failure);
  }

  bootstrap.success.dispose();

  const started = evaluate(sandbox, scriptSource(script), limits);

  if (Result.isFailure(started)) {
    return yield* scriptFailure(sandbox, started.failure);
  }

  const settled = sandbox.context.resolvePromise(started.success);

  started.success.dispose();
  yield* drainJobs(sandbox, limits);

  const finished = yield* Effect.promise(() => settled).pipe(
    Effect.raceFirst(Deferred.await(sandbox.crashed)),
    Effect.mapError((reason) => scriptFailure(sandbox, reason)),
    Effect.timeoutOption(
      Duration.millis(Math.max(0, sandbox.deadline - Date.now()))
    )
  );

  if (Option.isNone(finished)) {
    return yield* scriptFailure(sandbox, timeoutReason(limits));
  }

  if (finished.value.error) {
    return yield* scriptFailure(
      sandbox,
      thrownReason(sandbox, finished.value.error, limits)
    );
  }

  const json = sandbox.context.getString(finished.value.value);

  finished.value.value.dispose();

  const returned = yield* Effect.try({
    catch: () =>
      scriptFailure(sandbox, "The script returned a value that is not JSON."),
    try: () => z.json().parse(JSON.parse(json)),
  });

  return {
    logs: [...sandbox.logs],
    result: returned,
  } satisfies CodemodeOutput;
});

export const runCodemodeScript = (
  script: string,
  names: readonly string[],
  call: CodemodeToolCall,
  limits: CodemodeLimits = CODEMODE_LIMITS
) =>
  Effect.scoped(
    Effect.gen(function* runInOwnSandbox() {
      const sandbox = yield* Effect.acquireRelease(
        openSandbox(limits),
        closeSandbox
      );

      const runToolCall = yield* FiberSet.makeRuntime();

      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          sandbox.closed = true;
        })
      );

      return yield* runInSandbox(
        sandbox,
        runToolCall,
        script,
        names,
        call,
        limits
      );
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
