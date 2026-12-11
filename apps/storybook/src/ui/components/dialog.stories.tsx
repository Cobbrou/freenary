import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { children: null },
  component: Dialog,
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger render={<Button variant="tertiary" />}>
        Change category
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Apply to every Carrefour transaction?</DialogTitle>
          <DialogDescription>
            Freenary can file past and future Carrefour payments under
            Groceries.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="tertiary" />}>
            Cancel
          </DialogClose>
          <Button variant="secondary">Only this one</Button>
          <Button>All of them</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  title: "Organisms/Dialog",
});

export const Closed = meta.story({});

export const Open = meta.story({ args: { defaultOpen: true } });

export const Alert = meta.story({ args: { alert: true, defaultOpen: true } });
