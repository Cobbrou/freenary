import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantModelSelectorView } from "@/features/assistant-chat/ui/assistant-model-selector-view";

type Props = ComponentProps<typeof AssistantModelSelectorView>;

const ControlledSelector = ({
  onOpenChange,
  open: initial,
  ...props
}: Props) => {
  const [open, setOpen] = useState(initial);

  return (
    <AssistantModelSelectorView
      {...props}
      onOpenChange={(next) => {
        setOpen(next);
        onOpenChange(next);
      }}
      open={open}
    />
  );
};

const meta = preview.meta({
  args: {
    browserModels: {
      data: [
        { id: "Qwen3-4B-q4f16_1-MLC", label: "Qwen3 4B", vramMb: 3432 },
        {
          id: "Llama-3.2-3B-Instruct-q4f16_1-MLC",
          label: "Llama 3.2 3B",
          vramMb: 2264,
        },
      ],
      isError: false,
      isPending: false,
      onRetry: fn(),
    },
    cancelled: false,
    disabled: false,
    onCancelLoad: fn(),
    onOpenChange: fn(),
    onPick: fn(),
    open: false,
    selected: "server",
    serverModel: "gpt-oss-20b",
    subscriptionModels: {
      choices: [],
      failed: false,
      hasSubscriptions: false,
      onRetry: fn(),
      pending: false,
      selectedLabel: null,
    },
    webGpu: true,
  },
  component: ControlledSelector,
  title: "App/Features/Assistant chat/Assistant model selector",
});

export const ServerModel = meta.story({});

export const Open = meta.story({ args: { open: true } });

export const CatalogLoading = meta.story({
  args: {
    browserModels: {
      data: undefined,
      isError: false,
      isPending: true,
      onRetry: fn(),
    },
    open: true,
  },
});

export const CatalogFailed = meta.story({
  args: {
    browserModels: {
      data: undefined,
      isError: true,
      isPending: false,
      onRetry: fn(),
    },
    open: true,
  },
});

export const NothingChosen = meta.story({ args: { selected: null } });

export const Downloading = meta.story({
  args: { loadingProgress: 0.42, selected: "Qwen3-4B-q4f16_1-MLC" },
});

export const Cancelled = meta.story({
  args: { cancelled: true, selected: "Qwen3-4B-q4f16_1-MLC" },
});

export const NoWebGpu = meta.story({ args: { open: true, webGpu: false } });
