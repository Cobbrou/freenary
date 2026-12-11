import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ReconnectBankButton } from "@/features/bank-connection/ui/reconnect-bank-button";

const meta = preview.meta({
  args: {
    institutionName: "Revolut",
    isReconnecting: false,
    onReconnect: fn(),
  },
  component: ReconnectBankButton,
  title: "App/Features/Bank connection/Reconnect bank button",
});

export const Default = meta.story({});

export const Reconnecting = meta.story({ args: { isReconnecting: true } });
