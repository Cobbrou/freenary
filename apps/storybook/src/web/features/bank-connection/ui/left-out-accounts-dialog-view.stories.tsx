import { fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { LeftOutAccountsDialogView } from "@/features/bank-connection/ui/left-out-accounts-dialog-view";

import { jointAccount } from "../fixtures";

const savings = {
  ...jointAccount,
  id: "pel",
  name: "PEL",
  transactionCount: 4,
  type: "PEL",
} as const;

const meta = preview.meta({
  args: {
    accounts: [jointAccount, savings],
    isDeleting: false,
    onClose: fn(),
    onDelete: fn(),
  },
  component: LeftOutAccountsDialogView,
  title: "App/Features/Bank connection/Left out accounts dialog",
});

export const TwoAccounts = meta.story({});

export const OneTicked = meta.story({
  play: async ({ canvasElement, userEvent }) => {
    const dialog = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await dialog.findByRole("checkbox", { name: /compte joint/iu })
    );
  },
});

export const Deleting = meta.story({ args: { isDeleting: true } });

export const Closed = meta.story({ args: { accounts: [] } });
