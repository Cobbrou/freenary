import { useQuery } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import type { UIMessage } from "ai";
import { useCallback } from "react";

import { conversationQueryOptions } from "@/entities/conversation";
import { orpc } from "@/shared/api";

import { AssistantChat } from "./assistant-chat";
import { ConversationPageView } from "./conversation-page-view";

const route = getRouteApi("/_auth/ask/$conversationId");

export const ConversationPage = () => {
  const { conversationId } = route.useParams();
  const { q: pendingQuestion } = route.useSearch();
  const navigate = useNavigate();
  const conversation = useQuery(conversationQueryOptions(conversationId));
  const status = useQuery(orpc.assistant.getStatus.queryOptions());

  const clearPendingQuestion = useCallback(
    () =>
      navigate({
        params: { conversationId },
        replace: true,
        search: {},
        to: "/ask/$conversationId",
      }),
    [conversationId, navigate]
  );

  const isLoaded = conversation.data !== undefined && status.data !== undefined;

  /* SAFETY: `parts` is the JSON the assistant's own stream wrote, so the stored
     shape is `UIMessage["parts"]` by construction; the API cannot type a JSON
     column more precisely than that. */
  const initialMessages = (conversation.data?.messages ?? []) as UIMessage[];

  return (
    <ConversationPageView
      chat={
        conversation.data && status.data ? (
          <AssistantChat
            conversationId={conversationId}
            initialMessages={initialMessages}
            key={conversationId}
            onPendingQuestionSent={clearPendingQuestion}
            pendingQuestion={pendingQuestion}
            serverModel={status.data.serverModel}
          />
        ) : null
      }
      isMissing={conversation.isError}
      title={isLoaded ? (conversation.data?.title ?? null) : undefined}
    />
  );
};
