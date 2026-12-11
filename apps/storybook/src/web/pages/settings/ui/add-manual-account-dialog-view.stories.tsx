import { useState } from "react";
import { fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { AddManualAccountDialogView } from "@/pages/settings/ui/add-manual-account-dialog-view";

const Dialog = ({
  isCreating,
  onCreate,
}: {
  isCreating: boolean;
  onCreate: () => void;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <AddManualAccountDialogView
      currencyOptions={["EUR", "GBP", "USD", "CHF"]}
      defaultCurrency="EUR"
      isCreated={false}
      isCreating={isCreating}
      onCreate={onCreate}
      onCreatedCleared={fn()}
      onOpenChange={setOpen}
      open={open}
    />
  );
};

const meta = preview.meta({
  args: { isCreating: false, onCreate: fn() },
  component: Dialog,
  title: "App/Pages/Settings/Add manual account dialog",
});

export const Closed = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /add an asset or a loan/iu })
    );
  },
});

export const MissingFields = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /add an asset or a loan/iu })
    );

    const dialog = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await dialog.findByRole("button", { name: /^add$/iu })
    );
  },
});

export const Creating = meta.story({
  args: { isCreating: true },
  play: Open.input.play,
});
