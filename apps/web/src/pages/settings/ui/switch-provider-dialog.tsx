import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freenary/ui/components/dialog";

import { m } from "@/paraglide/messages.js";

interface SwitchProviderDialogProps {
  connectionCount: number | undefined;
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const SwitchProviderDialog = ({
  connectionCount,
  isOpen,
  onCancel,
  onConfirm,
}: SwitchProviderDialogProps) => (
  <Dialog
    alert
    onOpenChange={(next) => {
      if (!next) {
        onCancel();
      }
    }}
    open={isOpen}
  >
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{m.settings_integrations_switch_title()}</DialogTitle>
        <DialogDescription>
          {connectionCount === undefined
            ? m.settings_integrations_switch_description_uncounted()
            : m.settings_integrations_switch_description({
                count: connectionCount,
              })}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="tertiary" />}>
          {m.settings_cancel()}
        </DialogClose>
        <Button
          className="text-destructive hover:text-destructive"
          onClick={onConfirm}
          variant="ghost"
        >
          {m.settings_integrations_switch_confirm()}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
