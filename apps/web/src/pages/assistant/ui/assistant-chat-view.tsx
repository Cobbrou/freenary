import { Button } from "@freenary/ui/components/button";
import type { BrandAvatarState } from "@freenary/ui/lib/brand-avatar/states";
import type { UIMessage } from "ai";
import { RotateCwIcon } from "kubai-icons-react/line";
import type { ComponentProps, ReactNode } from "react";

import { assistantErrorMessage } from "@/features/assistant-chat";
import { m } from "@/paraglide/messages.js";

import { AssistantActivity } from "./assistant-activity";
import { AssistantAvatar } from "./assistant-avatar";
import { AssistantMessage } from "./assistant-message";
import { AssistantTranscript } from "./assistant-transcript";

interface TranscriptTailProps {
  avatarState: BrandAvatarState;
  error: Error | undefined;
  onRetry: () => void;
  retrying: boolean;
  awaitingFirstChunk: boolean;
}

export interface AssistantTurn {
  retrying: boolean;
  startedAt: number;
}

interface AssistantChatViewProps {
  avatarState: BrandAvatarState;
  awaitingFirstChunk: boolean;
  composer: ReactNode;
  error: Error | undefined;
  liveMessageId: string | undefined;
  messages: UIMessage[];
  modelStatus: ReactNode;
  onMakeDashboard: () => void;
  onRetry: (messageId: string | null) => void;
  settled: boolean;
  status: ComponentProps<typeof AssistantMessage>["status"];
  streamingMessageId: string | undefined;
  turn: AssistantTurn | undefined;
}

const TranscriptTail = ({
  avatarState,
  awaitingFirstChunk,
  error,
  onRetry,
  retrying,
}: TranscriptTailProps) => (
  <>
    {awaitingFirstChunk && (
      <div className="flex w-full gap-3">
        <AssistantAvatar className="mt-0.5 size-7" state={avatarState} />
        <AssistantActivity
          activity={{ kind: "thinking" }}
          retrying={retrying}
        />
      </div>
    )}
    {error && (
      <div
        className="text-destructive flex items-center gap-2 text-sm"
        role="alert"
      >
        <span>{assistantErrorMessage(error.message)}</span>
        <Button
          leadingIcon={RotateCwIcon}
          onClick={onRetry}
          size="compact"
          variant="ghost"
        >
          {m.assistant_retry()}
        </Button>
      </div>
    )}
  </>
);

export const AssistantChatView = ({
  avatarState,
  awaitingFirstChunk,
  composer,
  error,
  liveMessageId,
  messages,
  modelStatus,
  onMakeDashboard,
  onRetry,
  settled,
  status,
  streamingMessageId,
  turn,
}: AssistantChatViewProps) => (
  <div className="flex min-h-0 flex-1 flex-col gap-4">
    <AssistantTranscript scrollLabel={m.assistant_scroll_to_latest()}>
      {messages.map((message, index) => {
        const live = message.id === streamingMessageId;
        const isLastAnswer =
          message.role === "assistant" && index === messages.length - 1;

        return (
          <AssistantMessage
            avatarState={message.id === liveMessageId ? avatarState : undefined}
            key={message.id}
            latest={isLastAnswer}
            live={live}
            message={message}
            onMakeDashboard={settled ? onMakeDashboard : undefined}
            onRetry={isLastAnswer && settled ? onRetry : undefined}
            retrying={live && (turn?.retrying ?? false)}
            startedAt={live ? turn?.startedAt : undefined}
            status={live ? status : "ready"}
          />
        );
      })}
      <TranscriptTail
        avatarState={avatarState}
        awaitingFirstChunk={awaitingFirstChunk}
        error={error}
        onRetry={() => onRetry(null)}
        retrying={turn?.retrying ?? false}
      />
    </AssistantTranscript>
    {modelStatus}
    {composer}
  </div>
);
