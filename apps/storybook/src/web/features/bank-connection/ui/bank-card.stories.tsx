import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BankCard } from "@/features/bank-connection/ui/bank-card";

import { availableRow, connectedRow, pausedRow } from "../fixtures";

const meta = preview.meta({
  args: {
    connecting: false,
    disconnecting: false,
    hoverIndex: 0,
    item: { description: "Connected", row: connectedRow },
    onConnect: fn(),
    onDisconnect: fn(),
    registerHoverItem: fn(),
  },
  component: BankCard,
  decorators: [
    (Story) => (
      <ul className="w-96">
        <Story />
      </ul>
    ),
  ],
  title: "App/Features/Bank connection/Bank card",
});

export const Connected = meta.story({});

export const Paused = meta.story({
  args: { item: { description: "Paused", row: pausedRow } },
});

export const Available = meta.story({
  args: { item: { description: "France", row: availableRow } },
});

export const Connecting = meta.story({
  args: { connecting: true, item: { description: null, row: availableRow } },
});
