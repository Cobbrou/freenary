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
import { useState } from "react";

import {
  useRecategoriseTransactions,
  useSyncAccounts,
} from "@/features/account-sync";
import { m } from "@/paraglide/messages.js";

import { SettingsSection } from "./settings-section";

export const RecategoriseSection = () => {
  const { isRecategorising, recategorise } = useRecategoriseTransactions();
  const { isSyncing } = useSyncAccounts();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <SettingsSection
      action={
        <Dialog alert onOpenChange={setIsOpen} open={isOpen}>
          <DialogTrigger
            render={
              <Button
                disabled={isSyncing}
                loading={isRecategorising}
                variant="tertiary"
              />
            }
          >
            {m.settings_recategorise_action_ellipsis()}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {m.settings_recategorise_confirm_title()}
              </DialogTitle>
              <DialogDescription>
                {m.settings_recategorise_confirm_description()}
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
      }
      description={m.settings_recategorise_description()}
      title={m.settings_recategorise_row_title()}
    />
  );
};
