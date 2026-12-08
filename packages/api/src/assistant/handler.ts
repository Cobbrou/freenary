import { requestSession } from "@freenary/auth";
import { AI_CHAT_RATE_LIMIT } from "@freenary/auth/policy";
import { createRouterClient, ORPCError } from "@orpc/server";
import type { UIMessage } from "ai";
import { convertToModelMessages, stepCountIs, streamText } from "ai";
import { Data, Effect, Match } from "effect";
import type { RequestLogger } from "evlog";
import { createAILogger } from "evlog/ai";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import { isJsonRequest } from "../lib/json-request";
import { consumeRateLimit } from "../lib/rate-limit";
import { appRouter } from "../routers/index";
import { assistantToolsWithCodemode } from "./codemode";
import {
  appendTurn,
  conversationMessages,
  ownedConversation,
} from "./conversation";
import { assistantSystemPrompt, promptDashboards } from "./prompt";
import { parseAssistantSource, resolveAssistantModel } from "./provider";
import type { AssistantSource } from "./provider";
import { REASONING_EFFORTS } from "./subscription/providers";
import { defaultSubscriptionDeps } from "./subscription/store";
import type { SubscriptionDeps } from "./subscription/store";
import { failureOf } from "./subscription/types";
import {
  answerableParts,
  isFailedOutcome,
  LOCALE,
  MAX_QUESTION_CHARS,
  MAX_STEPS,
  regeneratedTurnIds,
  replayableRows,
} from "./turn";

export interface AssistantChatOptions {
  request: Request;
  log: RequestLogger;
}

type ChatRefusalReason =
  | { readonly kind: "rate-limited"; readonly cause: unknown }
  | { readonly kind: "rate-limit-unavailable"; readonly cause: unknown }
  | { readonly kind: "malformed-body"; readonly cause: unknown }
  | { readonly kind: "question-too-long"; readonly chars: number };

class ChatRequestRefused extends Data.TaggedError("ChatRequestRefused")<{
  readonly reason: ChatRefusalReason;
}> {}

const questionSchema = z.looseObject({
  id: z.string().optional(),
  parts: z.array(z.object({ text: z.string(), type: z.literal("text") })),
  role: z.literal("user"),
});

const chatRequestSchema = z.object({
  dashboardId: z.string().max(64).optional(),
  effort: z.enum(REASONING_EFFORTS).optional(),
  id: z.string().max(64),
  locale: z.string().regex(LOCALE).optional(),
  messageId: z.string().optional(),
  messages: z.array(z.looseObject({ role: z.string() })).default([]),
  source: z.string().max(256).optional(),
  today: z.iso.date().optional(),
  trigger: z.string().optional(),
});

const REGENERATE_TRIGGER = "regenerate-message";

export const rateLimitRefusal = (cause: unknown): ChatRefusalReason =>
  cause instanceof ORPCError && cause.code === "TOO_MANY_REQUESTS"
    ? { cause, kind: "rate-limited" }
    : { cause, kind: "rate-limit-unavailable" };

export const refusalResponse = Match.type<ChatRefusalReason>().pipe(
  Match.discriminatorsExhaustive("kind")({
    "malformed-body": () => new Response("bad_request", { status: 400 }),
    "question-too-long": () =>
      new Response("question_too_long", { status: 400 }),
    "rate-limit-unavailable": () =>
      new Response("unavailable", { status: 503 }),
    "rate-limited": () => new Response("rate_limited", { status: 429 }),
  })
);

const SCRIPT_CALL_RATE_LIMITED =
  "The chat rate limit is reached: each tool call inside a script counts as one message.";

const consumeScriptToolCall = (userId: string): Promise<void> =>
  Effect.runPromise(
    Effect.tryPromise({
      catch: (cause) =>
        new Error(
          rateLimitRefusal(cause).kind === "rate-limited"
            ? SCRIPT_CALL_RATE_LIMITED
            : "The rate limit could not be checked.",
          { cause }
        ),
      try: () => consumeRateLimit(`ai-chat:${userId}`, AI_CHAT_RATE_LIMIT),
    })
  );

const postedText = (question: z.infer<typeof questionSchema>): string =>
  question.parts.map((part) => part.text).join("\n");

export const admitChatRequest = Effect.fnUntraced(
  function* admit(request: Request) {
    const payload = yield* Effect.tryPromise({
      catch: (cause) =>
        new ChatRequestRefused({ reason: { cause, kind: "malformed-body" } }),
      try: () => request.json(),
    });

    const parsedBody = chatRequestSchema.safeParse(payload);

    if (!parsedBody.success) {
      return yield* new ChatRequestRefused({
        reason: { cause: parsedBody.error, kind: "malformed-body" },
      });
    }

    const parsedQuestion = questionSchema.safeParse(
      parsedBody.data.messages.at(-1)
    );

    if (!parsedQuestion.success) {
      return yield* new ChatRequestRefused({
        reason: { cause: parsedQuestion.error, kind: "malformed-body" },
      });
    }

    const source = parseAssistantSource(
      parsedBody.data.source,
      parsedBody.data.effort
    );

    if (source === null) {
      return yield* new ChatRequestRefused({
        reason: { cause: parsedBody.data.source, kind: "malformed-body" },
      });
    }

    const chars = postedText(parsedQuestion.data).length;

    if (chars > MAX_QUESTION_CHARS) {
      return yield* new ChatRequestRefused({
        reason: { chars, kind: "question-too-long" },
      });
    }

    return { body: parsedBody.data, question: parsedQuestion.data, source };
  },
  Effect.catchTag("ChatRequestRefused", (refused) =>
    Effect.succeed(refusalResponse(refused.reason))
  )
);

export const chargeChatRequest = (userId: string) =>
  Effect.runPromise(
    Effect.tryPromise({
      catch: (cause) =>
        new ChatRequestRefused({ reason: rateLimitRefusal(cause) }),
      try: () => consumeRateLimit(`ai-chat:${userId}`, AI_CHAT_RATE_LIMIT),
    }).pipe(
      Effect.as(null),
      Effect.catchTag("ChatRequestRefused", (refused) =>
        Effect.succeed(refusalResponse(refused.reason))
      )
    )
  );

export const chatModel = async (
  userId: string,
  source: AssistantSource,
  deps: SubscriptionDeps = defaultSubscriptionDeps
) => {
  const resolved = await resolveAssistantModel(userId, source, deps).catch(
    (error: Error) => {
      const failure = failureOf(error);

      if (
        failure?.kind === "subscription_expired" ||
        failure?.kind === "subscription_missing"
      ) {
        return new Response(failure.kind, { status: 409 });
      }

      if (failure?.kind === "provider_request") {
        return new Response("provider_unavailable", { status: 502 });
      }

      throw error;
    }
  );

  if (resolved === "unconfigured") {
    return new Response("unconfigured", { status: 503 });
  }

  if (resolved === "subscriptions_disabled") {
    return new Response("subscriptions_disabled", { status: 403 });
  }

  if (resolved === "unsupported_effort") {
    return new Response("unsupported_effort", { status: 400 });
  }

  return resolved;
};

export const handleAssistantChat = async ({
  log,
  request,
}: AssistantChatOptions): Promise<Response> => {
  if (!isJsonRequest(request)) {
    return new Response("unsupported_media_type", { status: 415 });
  }

  const session = await requestSession(request.headers);

  if (!session?.user) {
    return new Response("unauthorized", { status: 401 });
  }

  const admitted = await Effect.runPromise(admitChatRequest(request));

  if (admitted instanceof Response) {
    return admitted;
  }

  const { body, question: postedQuestion, source } = admitted;

  const resolved = await chatModel(session.user.id, source);

  if (resolved instanceof Response) {
    return resolved;
  }

  const refused = await chargeChatRequest(session.user.id);

  if (refused) {
    return refused;
  }

  const api = createRouterClient(appRouter, {
    context: {
      auth: null,
      headers: request.headers,
      session,
      subscriptions: defaultSubscriptionDeps,
    },
  });

  const [conversation, accounts, dashboards] = await Promise.all([
    ownedConversation(session.user.id, body.id),
    api.budget.getAccounts(),
    promptDashboards(api, body.dashboardId),
  ]);

  if (!conversation) {
    return new Response("not_found", { status: 404 });
  }

  const stored = await conversationMessages(conversation.id);

  /* SAFETY: `postedQuestion` was parsed as a user message carrying only text
     parts, which is a structurally valid `UIMessage` for the SDK. */
  const question = postedQuestion as UIMessage;
  const replaceMessageIds = regeneratedTurnIds(
    stored,
    body.trigger === REGENERATE_TRIGGER ? { messageId: body.messageId } : null
  );

  /* SAFETY: the stream route writes `UIMessage.parts` as produced, and the only
     other writer, `assistant.saveTurn`, admits parts through `answerPartSchema`
     in `routers/assistant.ts`: each a plain object whose `type` is a string,
     which is the whole of what `UIMessage["parts"]` guarantees structurally. */
  const history = replayableRows(stored, replaceMessageIds).map(
    (row) =>
      ({
        id: row.id,
        parts: row.parts,
        role: row.role === "USER" ? "user" : "assistant",
      }) as UIMessage
  );

  const originalMessages = [...history, question];

  const ai = createAILogger(log);

  const stream = streamText({
    abortSignal: request.signal,
    instructions: resolved.instructions(
      assistantSystemPrompt(
        accounts,
        body.locale ?? "en",
        body.today ?? Temporal.Now.plainDateISO("UTC").toString(),
        dashboards
      )
    ),
    messages: await convertToModelMessages(originalMessages),
    model: ai.wrap(resolved.model),
    providerOptions: resolved.providerOptions,
    stopWhen: stepCountIs(MAX_STEPS),
    toolChoice: "auto",
    tools: resolved.tools(
      assistantToolsWithCodemode(
        api,
        { conversationId: conversation.id },
        { beforeToolCall: () => consumeScriptToolCall(session.user.id) }
      )
    ),
  });

  const answerId = crypto.randomUUID();

  return stream.toUIMessageStreamResponse({
    generateMessageId: () => answerId,
    onFinish: ({ finishReason, isAborted, responseMessage }) => {
      const parts = answerableParts(responseMessage.parts);

      return appendTurn(conversation.id, question.parts, parts, {
        answerId,
        failed: isFailedOutcome({ finishReason, isAborted, parts }),
        replaceMessageIds,
      });
    },
    originalMessages,
  });
};
