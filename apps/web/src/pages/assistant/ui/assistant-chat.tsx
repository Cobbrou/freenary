import { isFailedAnswer } from "@freenary/api/assistant/turn";
import type { UIMessage } from "ai";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  AssistantModelStatus,
  useAssistantChat,
} from "@/features/assistant-chat";
import { m } from "@/paraglide/messages.js";

import { assistantAvatarState } from "../model/avatar-state";
import { isToolPart } from "../model/execution";
import { livenessOf } from "../model/liveness";
import { AssistantChatView } from "./assistant-chat-view";
import { AssistantComposer } from "./assistant-composer";

interface AssistantChatProps {
  conversationId: string;
  initialMessages: UIMessage[];
  onPendingQuestionSent: () => void;
  pendingQuestion: string | undefined;
  serverModel: string | null;
}

const ACKNOWLEDGE_MS = 1600;

const STORED_FAILURE = new Error("answer_failed");

export const AssistantChat = ({
  conversationId,
  initialMessages,
  onPendingQuestionSent,
  pendingQuestion,
  serverModel,
}: AssistantChatProps) => {
  const [composerActive, setComposerActive] = useState(false);
  const [draft, setDraft] = useState("");
  const [justFinished, setJustFinished] = useState(false);
  const [turn, setTurn] = useState<{ retrying: boolean; startedAt: number }>();
  const [queuedQuestion, setQueuedQuestion] = useState<string>();
  const acknowledgeTimer = useRef(0);
  const lastQuestion = useRef("");
  const pendingSent = useRef(false);
  const queuedSent = useRef(false);

  const { chat, model } = useAssistantChat({
    conversationId,
    initialMessages,
    onError: () => setDraft((current) => current || lastQuestion.current),
    onFinish: ({ isAbort }) => {
      if (isAbort) {
        return;
      }

      setDraft((current) => (current === lastQuestion.current ? "" : current));
      setJustFinished(true);
      window.clearTimeout(acknowledgeTimer.current);
      acknowledgeTimer.current = window.setTimeout(
        () => setJustFinished(false),
        ACKNOWLEDGE_MS
      );
    },
    serverModel,
  });

  const { error, messages, regenerate, sendMessage, status, stop } = chat;
  const { cancelled, commit } = model;
  const wasCancelled = useRef(cancelled);

  useEffect(() => () => window.clearTimeout(acknowledgeTimer.current), []);

  useEffect(() => {
    const justCancelled = cancelled && !wasCancelled.current;
    wasCancelled.current = cancelled;

    if (!justCancelled) {
      return;
    }

    const waiting =
      (queuedSent.current ? undefined : queuedQuestion) ??
      (pendingSent.current ? undefined : pendingQuestion);

    if (waiting === undefined) {
      return;
    }

    setDraft((current) => current || waiting);
    setQueuedQuestion(undefined);

    if (pendingQuestion !== undefined && !pendingSent.current) {
      pendingSent.current = true;
      onPendingQuestionSent();
    }
  }, [cancelled, onPendingQuestionSent, pendingQuestion, queuedQuestion]);

  const ask = useCallback(
    (text: string) => {
      lastQuestion.current = text;
      setTurn({ retrying: false, startedAt: Date.now() });
      sendMessage({ text });
    },
    [sendMessage]
  );

  useEffect(() => {
    if (pendingQuestion !== undefined && !pendingSent.current) {
      commit();
    }
  }, [commit, pendingQuestion]);

  useEffect(() => {
    if (queuedQuestion === undefined || queuedSent.current || !model.ready) {
      return;
    }

    queuedSent.current = true;
    ask(queuedQuestion);
  }, [ask, model.ready, queuedQuestion]);

  useEffect(() => {
    if (
      pendingQuestion === undefined ||
      pendingSent.current ||
      !model.ready ||
      messages.length > 0
    ) {
      return;
    }

    pendingSent.current = true;
    ask(pendingQuestion);
    onPendingQuestionSent();
  }, [
    ask,
    messages.length,
    model.ready,
    onPendingQuestionSent,
    pendingQuestion,
  ]);

  const redo = useCallback(
    (messageId: string | null) => {
      setTurn({ retrying: true, startedAt: Date.now() });
      regenerate(messageId === null ? undefined : { messageId });
    },
    [regenerate]
  );

  const lastMessage = messages.at(-1);
  const storedFailure =
    error === undefined &&
    status === "ready" &&
    lastMessage !== undefined &&
    isFailedAnswer(lastMessage)
      ? STORED_FAILURE
      : undefined;

  const shownError = error ?? storedFailure;
  const toolRunning =
    lastMessage?.parts.some(
      (part) =>
        isToolPart(part) &&
        (part.state === "input-streaming" || part.state === "input-available")
    ) ?? false;

  const avatarState = assistantAvatarState({
    composerActive,
    hasError: error !== undefined,
    justFinished,
    status,
    toolRunning,
  });

  const { awaitingFirstChunk, liveMessageId, streamingMessageId } = livenessOf({
    attention: justFinished || composerActive || error !== undefined,
    messages,
    status,
  });

  const streaming = status === "streaming" || status === "submitted";
  const settled =
    status === "ready" && model.ready && storedFailure === undefined;

  const makeDashboard = useCallback(
    () => ask(m.ask_make_dashboard_prompt()),
    [ask]
  );

  return (
    <AssistantChatView
      avatarState={avatarState}
      awaitingFirstChunk={awaitingFirstChunk}
      composer={
        <AssistantComposer
          disabled={!(model.ready || model.deferred)}
          model={model}
          onActiveChange={setComposerActive}
          onSend={(text) => {
            setDraft("");
            setComposerActive(false);

            if (model.ready) {
              ask(text);

              return;
            }

            commit();
            queuedSent.current = false;
            setQueuedQuestion(text);
          }}
          onStop={stop}
          onValueChange={setDraft}
          placeholder={m.ask_follow_up_placeholder()}
          serverModel={serverModel}
          streaming={streaming}
          value={draft}
        />
      }
      error={shownError}
      liveMessageId={liveMessageId}
      messages={messages}
      modelStatus={
        <AssistantModelStatus
          browserModel={model.browserModel}
          deferred={model.deferred}
          selected={model.selected}
          webGpu={model.webGpu}
        />
      }
      onMakeDashboard={makeDashboard}
      onRetry={redo}
      settled={settled}
      status={status}
      streamingMessageId={streamingMessageId}
      turn={turn}
    />
  );
};
