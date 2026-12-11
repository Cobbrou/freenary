import { ItemGroup } from "@freenary/ui/components/item";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SubscriptionRowView } from "@/pages/settings/ui/assistant-subscription-list-view";

const meta = preview.meta({
  args: {
    canConnect: true,
    connected: undefined,
    isConnecting: false,
    isDisconnecting: false,
    onConnect: fn(),
    onDisconnect: fn(),
    provider: "anthropic",
  },
  component: SubscriptionRowView,
  decorators: [
    (Story) => (
      <ItemGroup className="w-144">
        <Story />
      </ItemGroup>
    ),
  ],
  title: "App/Pages/Settings/Assistant subscription row",
});

export const NotConnected = meta.story({});

export const Connecting = meta.story({ args: { isConnecting: true } });

export const ConnectedWithEmail = meta.story({
  args: {
    connected: { accountEmail: "camille@example.com", provider: "anthropic" },
  },
});

export const ConnectedWithoutEmail = meta.story({
  args: {
    connected: { accountEmail: null, provider: "openai" },
    provider: "openai",
  },
});

export const ConnectedButTurnedOff = meta.story({
  args: {
    canConnect: false,
    connected: { accountEmail: null, provider: "anthropic" },
  },
});

export const ConfirmDisconnect = meta.story({
  args: {
    connected: { accountEmail: "camille@example.com", provider: "anthropic" },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /disconnect/iu }));
  },
});
