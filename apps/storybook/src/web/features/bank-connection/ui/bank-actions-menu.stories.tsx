import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BankActionsMenu } from "@/features/bank-connection/ui/bank-actions-menu";

import { boursorama, expiredRevolut } from "../fixtures";

const meta = preview.meta({
  args: {
    connection: boursorama,
    institutionName: "Boursorama",
    isDisconnecting: false,
    isRedirecting: false,
    isSyncing: false,
    onDisconnect: fn(),
    onReconnect: fn(),
    onSync: fn(),
  },
  component: BankActionsMenu,
  title: "App/Features/Bank connection/Bank actions menu",
});

export const Closed = meta.story({});

export const Active = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for Boursorama" })
    );
  },
});

export const Expired = meta.story({
  args: { connection: expiredRevolut, institutionName: "Revolut" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for Revolut" })
    );
  },
});

export const Syncing = meta.story({ args: { isSyncing: true } });
