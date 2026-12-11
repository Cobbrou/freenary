import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import {
  AssistantModelStatus,
  useAssistantModel,
  useStartChat,
} from "@/features/assistant-chat";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";
import { authClient, firstNameOf } from "@/shared/auth";

import { AssistantComposer } from "./assistant-composer";
import { NewChatPageView } from "./new-chat-page-view";

const route = getRouteApi("/_auth/ask/");

export const NewChatPage = () => {
  const { draft: seededDraft } = route.useSearch();
  const [draft, setDraft] = useState(seededDraft ?? "");
  const { data: session } = authClient.useSession();
  const status = useQuery(orpc.assistant.getStatus.queryOptions());
  const { isStarting, startChat } = useStartChat();
  const serverModel = status.data?.serverModel ?? null;
  const model = useAssistantModel(serverModel);

  const suggestions = useMemo(
    () => [
      m.assistant_suggestion_spending(),
      m.assistant_suggestion_cash_flow(),
      m.assistant_suggestion_recurring(),
      m.ask_suggestion_dashboard(),
    ],
    []
  );

  return (
    <NewChatPageView
      firstName={firstNameOf(session?.user)}
      modelStatus={
        <AssistantModelStatus
          browserModel={model.browserModel}
          deferred={model.deferred}
          selected={model.selected}
          webGpu={model.webGpu}
        />
      }
      renderComposer={({ onActiveChange }) => (
        <AssistantComposer
          disabled={isStarting || model.selected === null}
          model={status.data === undefined ? null : model}
          onActiveChange={onActiveChange}
          onSend={startChat}
          onValueChange={setDraft}
          placeholder={m.ask_composer_placeholder()}
          serverModel={serverModel}
          streaming={isStarting}
          suggestions={suggestions}
          value={draft}
        />
      )}
    />
  );
};
