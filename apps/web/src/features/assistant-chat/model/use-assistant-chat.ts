import { useChat } from "@ai-sdk/react";
import { localDay } from "@freenary/api/assistant/prompt";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo } from "react";

import {
  assistantStatusQueryOptions,
  usableSubscriptionsOf,
} from "@/entities/assistant-subscription";
import type { ReasoningEffort } from "@/entities/assistant-subscription";
import {
  publishDashboardUpdate,
  savedDashboardsOf,
} from "@/entities/dashboard";
import { getLocale } from "@/paraglide/runtime.js";
import { client, orpc } from "@/shared/api";
import { getServerUrl } from "@/shared/config";

import type { BrowserModelStatus } from "./browser/engine";
import {
  BROWSER_MODELS_QUERY_KEY,
  browserModelCatalog,
  loadBrowserModel,
  useBrowserModel,
  useWebGpuSupport,
} from "./browser/engine";
import { defaultBrowserModel } from "./browser/models";
import { createBrowserChatTransport } from "./browser/transport";
import {
  isBrowserChoice,
  rememberModel,
  resolveModelChoice,
  SERVER_MODEL,
  useRememberedModel,
} from "./model-choice";
import { useModelEffort } from "./use-model-effort";

export interface AssistantChatOptions {
  conversationId: string | undefined;
  dashboardId?: string;
  initialMessages?: UIMessage[];
  onError?: () => void;
  onFinish?: (outcome: { isAbort: boolean; message: UIMessage }) => void;
  serverModel: string | null;
}

export interface AssistantModelState {
  browserModel: BrowserModelStatus;
  cancelled: boolean;
  commit: () => void;
  deferred: boolean;
  effort: ReasoningEffort | null;
  efforts: readonly ReasoningEffort[];
  ready: boolean;
  selected: string | null;
  webGpu: boolean | null;
}

export const browserLoadProgress = ({
  browserModel,
  selected,
}: AssistantModelState): number | undefined =>
  browserModel.phase === "loading" && browserModel.modelId === selected
    ? browserModel.progress
    : undefined;

export const useAssistantModel = (
  serverModel: string | null
): AssistantModelState => {
  const webGpu = useWebGpuSupport();
  const browserModel = useBrowserModel();
  const remembered = useRememberedModel();
  const status = useQuery(assistantStatusQueryOptions());
  const connected = useMemo(
    () =>
      status.isSuccess
        ? usableSubscriptionsOf(status.data).map(
            (subscription) => subscription.provider
          )
        : null,
    [status.data, status.isSuccess]
  );

  const needsDeviceDefault =
    serverModel === null && webGpu === true && !isBrowserChoice(remembered);

  const catalog = useQuery({
    enabled: needsDeviceDefault,
    queryFn: browserModelCatalog,
    queryKey: BROWSER_MODELS_QUERY_KEY,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const deviceDefault =
    needsDeviceDefault && catalog.data
      ? (defaultBrowserModel(catalog.data)?.id ?? null)
      : null;

  const selected = resolveModelChoice(
    remembered,
    serverModel,
    deviceDefault,
    connected
  );

  const { effort, efforts, pending: effortsPending } = useModelEffort(selected);
  const browserSelected = isBrowserChoice(selected);
  const cancelled =
    browserSelected &&
    browserModel.phase === "cancelled" &&
    browserModel.modelId === selected;

  const deferred = browserSelected && (selected !== remembered || cancelled);

  useEffect(() => {
    const engineBusy = browserModel.phase === "loading";
    const selectedAlreadyAttempted =
      browserModel.phase !== "idle" && browserModel.modelId === selected;

    if (
      browserSelected &&
      !deferred &&
      webGpu === true &&
      !(engineBusy || selectedAlreadyAttempted)
    ) {
      loadBrowserModel(selected);
    }
  }, [browserModel, browserSelected, deferred, selected, webGpu]);

  const commit = useCallback(() => {
    if (!deferred || selected === null) {
      return;
    }

    rememberModel(selected);

    if (cancelled) {
      void loadBrowserModel(selected);
    }
  }, [cancelled, deferred, selected]);

  const ready =
    (selected !== null && !browserSelected && !effortsPending) ||
    (browserSelected &&
      browserModel.phase === "ready" &&
      browserModel.modelId === selected);

  return {
    browserModel,
    cancelled,
    commit,
    deferred,
    effort,
    efforts,
    ready,
    selected,
    webGpu,
  };
};

export const useAssistantChat = ({
  conversationId,
  dashboardId,
  initialMessages,
  onError,
  onFinish,
  serverModel,
}: AssistantChatOptions) => {
  const queryClient = useQueryClient();
  const model = useAssistantModel(serverModel);
  const { effort, selected } = model;

  const transport = useMemo(
    () =>
      isBrowserChoice(selected)
        ? createBrowserChatTransport({
            client,
            dashboardId,
            locale: getLocale,
          })
        : new DefaultChatTransport({
            api: `${getServerUrl()}/ai/chat`,
            body: () => ({
              dashboardId,
              effort: effort ?? undefined,
              locale: getLocale(),
              source: selected ?? SERVER_MODEL,
              today: localDay(new Date()),
            }),
            credentials: "include",
          }),
    [dashboardId, effort, selected]
  );

  const chat = useChat({
    id: conversationId,
    messages: initialMessages,
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: orpc.assistant.getStatus.key(),
      });

      onError?.();
    },
    onFinish: ({ isAbort, message }) => {
      const saved = isAbort ? [] : savedDashboardsOf(message.parts);

      if (!isAbort) {
        void queryClient.invalidateQueries({ queryKey: orpc.assistant.key() });
      }

      if (saved.length > 0) {
        publishDashboardUpdate({
          dashboardIds: saved.map((dashboard) => dashboard.dashboardId),
          refresh: () =>
            queryClient.invalidateQueries({
              queryKey: orpc.dashboards.key(),
            }),
        });
      }

      onFinish?.({ isAbort, message });
    },
    transport,
  });

  return { chat, model };
};
