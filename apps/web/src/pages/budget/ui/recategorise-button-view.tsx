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
import { useState } from "react";

import { m } from "@/paraglide/messages.js";

interface RecategoriseButtonViewProps {
  isRecategorising: boolean;
  isSyncing: boolean;
  onConfirm: () => void;
}

export const RecategoriseButtonView = ({
  isRecategorising,
  isSyncing,
  onConfirm,
}: RecategoriseButtonViewProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        disabled={isSyncing}
        loading={isRecategorising}
        onClick={() => setIsOpen(true)}
        type="button"
        variant="ghost"
      >
        {m.settings_recategorise_action()}
      </Button>
      <Dialog alert onOpenChange={setIsOpen} open={isOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m.budget_recategorise_confirm_title()}</DialogTitle>
            <DialogDescription>
              {m.budget_recategorise_confirm_description()}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="tertiary" />}>
              {m.settings_cancel()}
            </DialogClose>
            <Button
              onClick={() => {
                setIsOpen(false);
                onConfirm();
              }}
            >
              {m.settings_recategorise_action()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
