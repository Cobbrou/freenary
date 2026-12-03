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

import { useRecategoriseTransactions } from "@/features/account-sync";
import { m } from "@/paraglide/messages.js";

interface RecategoriseButtonProps {
  isSyncing: boolean;
}

export const RecategoriseButton = ({ isSyncing }: RecategoriseButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const { isRecategorising, recategorise } = useRecategoriseTransactions();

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
                recategorise();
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
