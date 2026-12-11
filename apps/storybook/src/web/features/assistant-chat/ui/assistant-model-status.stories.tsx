import preview from "#.storybook/preview";
import { AssistantModelStatus } from "@/features/assistant-chat/ui/assistant-model-status";

const QWEN = "Qwen3-4B-q4f16_1-MLC";

const meta = preview.meta({
  args: {
    browserModel: { phase: "idle" },
    deferred: false,
    selected: null,
    webGpu: true,
  },
  component: AssistantModelStatus,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Assistant chat/Assistant model status",
});

export const NothingChosen = meta.story({});

export const NoWebGpu = meta.story({ args: { webGpu: false } });

export const DeviceDefault = meta.story({
  args: { deferred: true, selected: QWEN },
});

export const Cancelled = meta.story({
  args: { browserModel: { modelId: QWEN, phase: "cancelled" }, selected: QWEN },
});

export const LoadFailed = meta.story({
  args: {
    browserModel: {
      message: "out of GPU memory",
      modelId: QWEN,
      phase: "error",
    },
    selected: QWEN,
  },
});
