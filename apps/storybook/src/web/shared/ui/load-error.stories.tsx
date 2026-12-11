import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { LoadError } from "@/shared/ui/load-error";

const meta = preview.meta({
  args: {
    isRetrying: false,
    onRetry: fn(),
    title: "Transactions couldn't load",
  },
  component: LoadError,
  title: "App/Shared/Load error",
});

export const Default = meta.story({});

export const Retrying = meta.story({ args: { isRetrying: true } });
