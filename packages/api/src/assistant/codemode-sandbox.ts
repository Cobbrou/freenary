import { readFile } from "node:fs/promises";

import variant from "@jitl/quickjs-wasmfile-release-sync";
import { Deferred, Duration, Effect, Option, Result } from "effect";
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
  API_GLOBAL,
  sandboxInboundSchema,
  timeoutReason,
} from "./codemode-protocol";
import type {
  CallOutcome,
  CodemodeLimits,
  SandboxOutbound,
} from "./codemode-protocol";

const MAX_LOG_CHARS = 10_000;

const MAX_MESSAGE_CHARS = 1_000_000;

interface Sandbox {
  readonly context: QuickJSContext;
  readonly crashed: Deferred.Deferred<never, string>;
  readonly deadline: number;
  readonly logs: string[];
  readonly runtime: QuickJSRuntime;
  calls: number;
  logChars: number;
}

type CallTool = (name: string, inputJson: string) => Promise<CallOutcome>;

const WASM_PAGE_BYTES = 65_536;

const QUICKJS_INITIAL_PAGES = 256;

const WASM_MEMORY_HEADROOM_BYTES = 8 * 1024 * 1024;

const QUICKJS_WASM_URL = new URL(
  "emscripten-module.wasm",
  import.meta.resolve("@jitl/quickjs-wasmfile-release-sync")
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

const openSandbox = async (limits: CodemodeLimits): Promise<Sandbox> => {
  const quickJs = await newQuickJSWASMModuleFromVariant(
    newVariant(variant, {
      wasmMemory: sandboxMemory(limits),
      wasmModule: await WebAssembly.compile(await readFile(QUICKJS_WASM_URL)),
    })
  );

  const runtime = quickJs.newRuntime();
  const deadline = Date.now() + limits.timeoutMs;

  runtime.setMemoryLimit(limits.memoryBytes);
  runtime.setInterruptHandler(shouldInterruptAfterDeadline(deadline));

  return {
    calls: 0,
    context: runtime.newContext(),
    crashed: Deferred.makeUnsafe<never, string>(),
    deadline,
    logChars: 0,
    logs: [],
    runtime,
  };
};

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
) =>
  resolveCall(sandbox, deferred, outcome).pipe(
    Effect.andThen(drainJobs(sandbox, limits)),
    crashOnHostFailure(sandbox, limits)
  );

const appendLog = (sandbox: Sandbox, line: string) => {
  if (sandbox.logChars >= MAX_LOG_CHARS) {
    return;
  }

  sandbox.logChars += line.length;
  sandbox.logs.push(
    sandbox.logChars < MAX_LOG_CHARS ? line : "[later logs left out]"
  );
};

const callRefusal = (
  sandbox: Sandbox,
  inputHandle: QuickJSHandle,
  limits: CodemodeLimits
): string | undefined => {
  if (sandbox.calls > limits.toolCalls) {
    return `A script may call at most ${limits.toolCalls} tools; call ${sandbox.calls} was refused.`;
  }

  const inputChars = sandbox.context
    .getProp(inputHandle, "length")
    .consume((length) => sandbox.context.getNumber(length));

  return inputChars > MAX_MESSAGE_CHARS
    ? `The input of a tool call may hold at most ${MAX_MESSAGE_CHARS} characters.`
    : undefined;
};

const installHostFunctions = (
  sandbox: Sandbox,
  callTool: CallTool,
  limits: CodemodeLimits
) => {
  const { context } = sandbox;

  const callHandle = context.newFunction("call", (nameHandle, inputHandle) => {
    const deferred = context.newPromise();

    sandbox.calls += 1;

    const refusal = callRefusal(sandbox, inputHandle, limits);

    const answer =
      refusal === undefined
        ? callTool(
            context.getString(nameHandle),
            context.getString(inputHandle)
          )
        : Promise.resolve<CallOutcome>({ kind: "threw", message: refusal });

    Effect.runFork(
      Effect.promise(() => answer).pipe(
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
  script: string,
  names: readonly string[],
  callTool: CallTool,
  limits: CodemodeLimits
) {
  installHostFunctions(sandbox, callTool, limits);

  const bootstrap = evaluate(sandbox, bootstrapSource(names), limits);

  if (Result.isFailure(bootstrap)) {
    return yield* Effect.fail(bootstrap.failure);
  }

  bootstrap.success.dispose();

  const started = evaluate(sandbox, scriptSource(script), limits);

  if (Result.isFailure(started)) {
    return yield* Effect.fail(started.failure);
  }

  const settled = sandbox.context.resolvePromise(started.success);

  started.success.dispose();
  yield* drainJobs(sandbox, limits);

  const finished = yield* Effect.promise(() => settled).pipe(
    Effect.raceFirst(Deferred.await(sandbox.crashed)),
    Effect.timeoutOption(
      Duration.millis(Math.max(0, sandbox.deadline - Date.now()))
    )
  );

  if (Option.isNone(finished)) {
    return yield* Effect.fail(timeoutReason(limits));
  }

  if (finished.value.error) {
    return yield* Effect.fail(
      thrownReason(sandbox, finished.value.error, limits)
    );
  }

  const json = sandbox.context.getString(finished.value.value);

  if (json.length > MAX_MESSAGE_CHARS) {
    return yield* Effect.fail(
      `The script returned more than ${MAX_MESSAGE_CHARS} characters of JSON.`
    );
  }

  return yield* Effect.try({
    catch: () => "The script returned a value that is not JSON.",
    try: () => z.json().parse(JSON.parse(json)),
  });
});

const answers = new Map<number, (outcome: CallOutcome) => void>();

const send = (message: SandboxOutbound) => process.send?.(message);

const callTool: CallTool = (name, inputJson) => {
  const id = answers.size;
  const { promise, resolve } = Promise.withResolvers<CallOutcome>();

  answers.set(id, resolve);
  send({ id, inputJson, kind: "call", name });

  return promise;
};

process.on("disconnect", () => process.exit());

process.on("message", async (received) => {
  const message = sandboxInboundSchema.parse(received);

  if (message.kind === "answer") {
    answers.get(message.id)?.(message.outcome);

    return;
  }

  const { limits, names, script } = message;
  const sandbox = await openSandbox(limits);

  send(
    await Effect.runPromise(
      runInSandbox(sandbox, script, names, callTool, limits).pipe(
        Effect.match({
          onFailure: (reason): SandboxOutbound => ({
            kind: "failed",
            logs: sandbox.logs,
            reason: reason.slice(0, MAX_LOG_CHARS),
          }),
          onSuccess: (returned): SandboxOutbound => ({
            kind: "succeeded",
            logs: sandbox.logs,
            result: returned,
          }),
        })
      )
    )
  );
});
