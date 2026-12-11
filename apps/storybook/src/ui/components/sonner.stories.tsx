import { Button } from "@freenary/ui/components/button";
import { Toaster } from "@freenary/ui/components/sonner";
import { toast } from "sonner";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Toaster,
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => toast("Filters saved")} variant="tertiary">
        Default
      </Button>
      <Button
        onClick={() => toast.success("Accounts synced")}
        variant="tertiary"
      >
        Success
      </Button>
      <Button
        onClick={() => toast.info("Sync runs every 6 hours")}
        variant="tertiary"
      >
        Info
      </Button>
      <Button
        onClick={() => toast.warning("Your bank asks you to reconnect soon")}
        variant="tertiary"
      >
        Warning
      </Button>
      <Button
        onClick={() => toast.error("The bank refused the request")}
        variant="tertiary"
      >
        Error
      </Button>
    </div>
  ),
  title: "Molecules/Toast",
});

export const Triggers = meta.story({});

export const Shown = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Success" }));
  },
});
