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

interface TurnOffDialogProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  provider: string;
}

export const TurnOffDialog = ({
  isOpen,
  onCancel,
  onConfirm,
  provider,
}: TurnOffDialogProps) => (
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
        <DialogTitle>
          {m.settings_integrations_turn_off_title({ provider })}
        </DialogTitle>
        <DialogDescription>
          {m.settings_integrations_turn_off_description()}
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
          {m.setup_turn_off()}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
