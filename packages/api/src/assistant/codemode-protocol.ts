import { Duration } from "effect";
import { z } from "zod";

export const API_GLOBAL = "freenary";

export type JsonValue = z.core.util.JSONType;

const codemodeLimitsSchema = z
  .object({
    killAfterMs: z.number(),
    memoryBytes: z.number(),
    timeoutMs: z.number(),
    toolCalls: z.number(),
  })
  .readonly();

export type CodemodeLimits = z.infer<typeof codemodeLimitsSchema>;

const callOutcomeSchema = z.discriminatedUnion("kind", [
  z.object({ json: z.string(), kind: z.literal("returned") }),
  z.object({ kind: z.literal("threw"), message: z.string() }),
]);

export type CallOutcome = z.infer<typeof callOutcomeSchema>;

export const sandboxInboundSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("run"),
    limits: codemodeLimitsSchema,
    names: z.array(z.string()),
    script: z.string(),
  }),
  z.object({
    id: z.number(),
    kind: z.literal("answer"),
    outcome: callOutcomeSchema,
  }),
]);

export type SandboxInbound = z.infer<typeof sandboxInboundSchema>;

export const sandboxOutboundSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.number(),
    inputJson: z.string(),
    kind: z.literal("call"),
    name: z.string(),
  }),
  z.object({
    kind: z.literal("succeeded"),
    logs: z.array(z.string()),
    result: z.custom<JsonValue>(),
  }),
  z.object({
    kind: z.literal("failed"),
    logs: z.array(z.string()),
    reason: z.string(),
  }),
]);

export type SandboxOutbound = z.infer<typeof sandboxOutboundSchema>;

export type SandboxToolCall = Extract<SandboxOutbound, { kind: "call" }>;

export const timeoutReason = (limits: CodemodeLimits) =>
  `The script ran longer than ${Duration.format(Duration.millis(limits.timeoutMs))} and was stopped.`;
