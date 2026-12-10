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
  connectionCount: number | undefined;
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  provider: string;
  stopsConnections: boolean;
}

const connectionsWarning = (connectionCount: number | undefined): string =>
  connectionCount === undefined
    ? m.settings_integrations_turn_off_connections_uncounted()
    : m.settings_integrations_turn_off_connections({ count: connectionCount });

export const TurnOffDialog = ({
  connectionCount,
  isOpen,
  onCancel,
  onConfirm,
  provider,
  stopsConnections,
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
          {stopsConnections ? ` ${connectionsWarning(connectionCount)}` : null}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="tertiary" />}>
          {m.settings_cancel()}
        </DialogClose>
        <Button onClick={onConfirm} variant="destructive">
          {m.setup_turn_off()}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
