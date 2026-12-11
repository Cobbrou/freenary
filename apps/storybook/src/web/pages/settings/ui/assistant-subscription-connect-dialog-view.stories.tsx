import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SubscriptionConnectDialogView } from "@/pages/settings/ui/assistant-subscription-connect-dialog-view";

const meta = preview.meta({
  args: {
    authorizationUrl: "https://claude.ai/oauth/authorize?client_id=freenary",
    error: null,
    isFinishing: false,
    onFinish: fn(),
    onOpenChange: fn(),
    provider: "anthropic",
  },
  component: SubscriptionConnectDialogView,
  title: "App/Pages/Settings/Assistant subscription connect dialog",
});

export const Anthropic = meta.story({});

export const OpenAi = meta.story({
  args: {
    authorizationUrl: "https://auth.openai.com/oauth/authorize",
    provider: "openai",
  },
});

export const Finishing = meta.story({ args: { isFinishing: true } });

export const CodeRejected = meta.story({
  args: {
    error: "That code didn't work. Copy it again from the sign-in page.",
  },
});

export const Closed = meta.story({ args: { authorizationUrl: null } });
