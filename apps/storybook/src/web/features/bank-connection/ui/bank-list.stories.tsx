import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BankList } from "@/features/bank-connection/ui/bank-list";

import { bankSections } from "../fixtures";

const meta = preview.meta({
  args: {
    connecting: null,
    disconnectingId: null,
    hasSearch: false,
    isError: false,
    isPending: false,
    onConnect: fn(),
    onDisconnect: fn(),
    sections: bankSections,
  },
  component: BankList,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Bank connection/Bank list",
});

export const Sections = meta.story({});

export const Connecting = meta.story({ args: { connecting: "FR:bnp" } });

export const Loading = meta.story({ args: { isPending: true } });

export const Failed = meta.story({ args: { isError: true } });

export const NoBanks = meta.story({ args: { sections: [] } });

export const NoSearchMatch = meta.story({
  args: { hasSearch: true, sections: [] },
});
