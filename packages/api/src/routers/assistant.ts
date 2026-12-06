import { AI_CHAT_RATE_LIMIT } from "@freenary/auth/policy";
import { ORPCError } from "@orpc/server";
import type { UIMessage } from "ai";
import { Match } from "effect";
import { z } from "zod";

import {
  appendTurn,
  conversationMessages,
  createConversation,
  deleteConversation,
  listConversations,
  ownedConversation,
} from "../assistant/conversation";
import { assistantModelId } from "../assistant/model-id";
import {
  completeSignIn,
  disconnectSubscription,
  startSignIn,
} from "../assistant/subscription/sign-in";
import {
  connectedSubscriptions,
  subscriptionModels,
} from "../assistant/subscription/store";
import {
  failureOf,
  SUBSCRIPTION_PROVIDERS,
} from "../assistant/subscription/types";
import type { SubscriptionFailure } from "../assistant/subscription/types";
import {
  answerableParts,
  hasContent,
  MAX_QUESTION_CHARS,
  regeneratedTurnIds,
} from "../assistant/turn";
import type { Context } from "../context";
import { protectedProcedure } from "../index";
import { consumeRateLimit } from "../lib/rate-limit";

const MAX_ANSWER_CHARS = 200_000;

const questionPartsSchema = z
  .array(z.object({ text: z.string(), type: z.literal("text") }))
  .min(1);

const TOOL_STATES = [
  "input-streaming",
  "input-available",
  "approval-requested",
  "approval-responded",
  "output-available",
  "output-error",
  "output-denied",
] as const;

const answerPartSchema = z.union([
  z.looseObject({ text: z.string(), type: z.literal("text") }),
  z.looseObject({ text: z.string(), type: z.literal("reasoning") }),
  z.looseObject({ type: z.literal("step-start") }),
  z.looseObject({
    state: z.enum(TOOL_STATES),
    toolCallId: z.string(),
    type: z.string().regex(/^tool-[a-z_]+$/u),
  }),
]);

const conversationInput = z.object({ conversationId: z.string().max(64) });

const requireConversation = async (userId: string, conversationId: string) => {
  const conversation = await ownedConversation(userId, conversationId);

  if (!conversation) {
    throw new ORPCError("NOT_FOUND", { message: "Conversation not found" });
  }

  return conversation;
};

const providerInput = z.object({ provider: z.enum(SUBSCRIPTION_PROVIDERS) });

const MAX_PASTED_CHARS = 8192;

const requireSubscriptions = ({ subscriptions }: Context): void => {
  if (!subscriptions.enabled) {
    throw new ORPCError("FORBIDDEN", { message: "subscriptions_disabled" });
  }
};

const rpcErrorOf = Match.type<SubscriptionFailure>().pipe(
  Match.discriminatorsExhaustive("kind")({
    provider_request: () =>
      new ORPCError("BAD_GATEWAY", { message: "provider_unavailable" }),
    sign_in_rejected: (failure) =>
      new ORPCError("BAD_REQUEST", { message: failure.reason }),
    subscription_expired: () =>
      new ORPCError("CONFLICT", { message: "subscription_expired" }),
    subscription_missing: () =>
      new ORPCError("NOT_FOUND", { message: "subscription_missing" }),
  })
);

const subscriptionError = (error: Error): never => {
  const failure = failureOf(error);

  throw failure === null ? error : rpcErrorOf(failure);
};

export const assistantRouter = {
  completeConnection: protectedProcedure
    .input(
      providerInput.extend({
        pasted: z.string().trim().min(1).max(MAX_PASTED_CHARS),
      })
    )
    .handler(async ({ context, input }) => {
      requireSubscriptions(context);

      await completeSignIn(
        context.session.user.id,
        input.provider,
        input.pasted,
        context.subscriptions
      ).catch(subscriptionError);

      return { ok: true };
    }),

  createConversation: protectedProcedure.handler(async ({ context }) => {
    const { id } = await createConversation(context.session.user.id);

    return { conversationId: id };
  }),

  deleteConversation: protectedProcedure
    .input(conversationInput)
    .handler(async ({ context, input }) => {
      await deleteConversation(context.session.user.id, input.conversationId);

      return { ok: true };
    }),

  disconnect: protectedProcedure
    .input(providerInput)
    .handler(async ({ context, input }) => {
      await disconnectSubscription(
        context.session.user.id,
        input.provider,
        context.subscriptions
      );

      return { ok: true };
    }),

  getConversation: protectedProcedure
    .input(conversationInput)
    .handler(async ({ context, input }) => {
      const conversation = await requireConversation(
        context.session.user.id,
        input.conversationId
      );

      const messages = await conversationMessages(conversation.id);

      return {
        conversationId: conversation.id,
        messages: messages.map((message) => ({
          id: message.id,
          metadata: { failed: message.failed },
          parts: message.parts,
          role:
            message.role === "USER"
              ? ("user" as const)
              : ("assistant" as const),
        })),
        title: conversation.title,
      };
    }),

  getStatus: protectedProcedure.handler(async ({ context }) => ({
    serverModel: assistantModelId(),
    subscriptions: await connectedSubscriptions(context.session.user.id),
    subscriptionsEnabled: context.subscriptions.enabled,
  })),

  listConversations: protectedProcedure.handler(async ({ context }) => ({
    conversations: await listConversations(context.session.user.id),
  })),

  listSubscriptionModels: protectedProcedure
    .input(providerInput)
    .handler(async ({ context, input }) => {
      requireSubscriptions(context);

      return {
        models: await subscriptionModels(
          context.session.user.id,
          input.provider,
          context.subscriptions
        ).catch(subscriptionError),
      };
    }),

  saveTurn: protectedProcedure
    .input(
      z.object({
        answer: z.object({
          id: z.uuid(),
          parts: z.array(answerPartSchema),
        }),
        conversationId: z.string(),
        failed: z.boolean().default(false),
        question: questionPartsSchema,
        regeneration: z
          .object({ messageId: z.string().optional() })
          .nullable()
          .default(null),
      })
    )
    .handler(async ({ context, input }) => {
      await consumeRateLimit(
        `ai-chat:${context.session.user.id}`,
        AI_CHAT_RATE_LIMIT
      );

      const questionChars = input.question.reduce(
        (total, part) => total + part.text.length,
        0
      );

      if (
        questionChars > MAX_QUESTION_CHARS ||
        JSON.stringify(input.answer.parts).length > MAX_ANSWER_CHARS
      ) {
        throw new ORPCError("BAD_REQUEST", { message: "Turn too large" });
      }

      const conversation = await requireConversation(
        context.session.user.id,
        input.conversationId
      );

      /* SAFETY: each part is a plain JSON object whose `type` is a string, which is the whole of what `UIMessage["parts"]` guarantees structurally. */
      const parts = answerableParts(input.answer.parts as UIMessage["parts"]);

      if (!(input.failed || hasContent(parts))) {
        throw new ORPCError("BAD_REQUEST", { message: "Empty answer" });
      }

      const stored = await conversationMessages(conversation.id);

      await appendTurn(conversation.id, input.question, parts, {
        answerId: input.answer.id,
        failed: input.failed,
        replaceMessageIds: regeneratedTurnIds(stored, input.regeneration),
      });

      return { ok: true };
    }),

  startConnection: protectedProcedure
    .input(providerInput)
    .handler(async ({ context, input }) => {
      requireSubscriptions(context);

      return {
        authorizationUrl: await startSignIn(
          context.session.user.id,
          input.provider,
          context.subscriptions
        ),
      };
    }),
};
