import { useState } from "react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

import { AssistantAvatar } from "./assistant-avatar";

export interface ComposerSlot {
  onActiveChange: (active: boolean) => void;
}

export const NewChatPageView = ({
  firstName,
  modelStatus,
  renderComposer,
}: {
  firstName: string;
  modelStatus: ReactNode;
  renderComposer: (slot: ComposerSlot) => ReactNode;
}) => {
  const [composerActive, setComposerActive] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
        <AssistantAvatar
          className="size-14"
          label={m.assistant_avatar_label()}
          state={composerActive ? "listening" : "idle"}
        />
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-semibold tracking-tight text-balance">
            {m.ask_new_chat_title({ name: firstName })}
          </h1>
          <p className="text-muted-foreground text-sm text-pretty">
            {m.ask_new_chat_description()}
          </p>
        </div>
      </div>
      {modelStatus}
      {renderComposer({ onActiveChange: setComposerActive })}
    </div>
  );
};
