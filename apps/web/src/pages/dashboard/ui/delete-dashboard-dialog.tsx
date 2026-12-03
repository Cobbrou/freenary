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

interface DeleteDashboardDialogProps {
  isDeleting: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
}

export const DeleteDashboardDialog = ({
  isDeleting,
  onConfirm,
  onOpenChange,
  open,
  title,
}: DeleteDashboardDialogProps) => (
  <Dialog alert onOpenChange={onOpenChange} open={open}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{m.dashboard_delete_title({ title })}</DialogTitle>
        <DialogDescription>
          {m.dashboard_delete_description()}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="tertiary" />}>
          {m.settings_cancel()}
        </DialogClose>
        <Button
          className="text-destructive hover:text-destructive"
          loading={isDeleting}
          onClick={onConfirm}
          variant="ghost"
        >
          {m.dashboard_delete_confirm()}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
