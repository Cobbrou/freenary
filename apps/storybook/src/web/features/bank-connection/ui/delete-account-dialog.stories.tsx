import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { DeleteAccountDialog } from "@/features/bank-connection/ui/delete-account-dialog";

const meta = preview.meta({
  args: {
    accountName: "Compte joint",
    isDeleting: false,
    onConfirm: fn(),
    transactionCount: 57,
  },
  component: DeleteAccountDialog,
  title: "App/Features/Bank connection/Delete account dialog",
});

export const Closed = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Delete Compte joint" })
    );
  },
});

export const Deleting = meta.story({
  args: { isDeleting: true },
  play: Open.input.play,
});
