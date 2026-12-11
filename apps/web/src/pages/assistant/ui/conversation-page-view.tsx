import { Button } from "@freenary/ui/components/button";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { MissingItem } from "@/shared/ui/missing-item";

import { AssistantChatSkeleton } from "./assistant-chat-skeleton";

export const ConversationPageView = ({
  chat,
  isMissing,
  title,
}: {
  chat: ReactNode;
  isMissing: boolean;
  title: string | null | undefined;
}) => {
  if (isMissing) {
    return (
      <MissingItem
        action={
          <Button render={<Link to="/ask" />} variant="secondary">
            {m.ask_new_chat()}
          </Button>
        }
        description={m.ask_chat_missing_description()}
        title={m.ask_chat_missing_title()}
      />
    );
  }

  if (title === undefined || chat === null) {
    return <AssistantChatSkeleton />;
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
      <h1 className="sr-only">{title ?? m.ask_untitled_chat()}</h1>
      {chat}
    </div>
  );
};
