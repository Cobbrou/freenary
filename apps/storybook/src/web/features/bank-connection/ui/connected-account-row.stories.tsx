import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ConnectedAccountRow } from "@/features/bank-connection/ui/connected-account-row";

import { checkingAccount, jointAccount } from "../fixtures";

const jointWithHistory = { ...jointAccount, transactionCount: 57 };

const meta = preview.meta({
  args: { account: checkingAccount, isDeleting: false, onDelete: fn() },
  component: ConnectedAccountRow,
  decorators: [
    (Story) => (
      <ul className="w-96">
        <Story />
      </ul>
    ),
  ],
  title: "App/Features/Bank connection/Connected account row",
});

export const Shared = meta.story({});

export const NotShared = meta.story({ args: { account: jointAccount } });

export const NotSharedWithHistory = meta.story({
  args: { account: jointWithHistory },
});

export const Deleting = meta.story({
  args: { account: jointWithHistory, isDeleting: true },
});
