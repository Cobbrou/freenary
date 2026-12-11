import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BankConnectionPanelView } from "@/features/bank-connection/ui/bank-connection-panel-view";

import { boursorama, expiredRevolut, institutions } from "../fixtures";

const meta = preview.meta({
  args: {
    banks: institutions,
    connecting: null,
    connections: [boursorama, expiredRevolut],
    disconnectingId: null,
    isBanksError: false,
    isBanksPending: false,
    isConnectionsMissing: false,
    isConnectionsPending: false,
    onConnect: fn(),
    onDisconnect: fn(),
    onReconnect: fn(),
    taxCountries: ["FR"],
  },
  component: BankConnectionPanelView,
  decorators: [
    (Story) => (
      <div className="w-128">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Bank connection/Bank connection panel",
});

export const Banks = meta.story({});

export const Searching = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "bnp");
  },
});

export const NoMatch = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "nothing like this");
  },
});

export const RedirectingToBank = meta.story({ args: { connecting: "bnp" } });

export const LoadingBanks = meta.story({
  args: { banks: [], isBanksPending: true },
});

export const BanksFailed = meta.story({
  args: { banks: [], isBanksError: true },
});

export const ConnectionsFailed = meta.story({
  args: { isConnectionsMissing: true },
});
