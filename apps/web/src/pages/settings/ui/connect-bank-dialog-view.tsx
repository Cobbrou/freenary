import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

export const ConnectBankDialogView = ({
  children,
}: {
  children: ReactNode;
}) => (
  <Dialog>
    <DialogTrigger
      render={
        <Button className="pointer-coarse:min-h-11" variant="secondary">
          {m.settings_bank_accounts_connect()}
        </Button>
      }
    />
    <DialogContent size="lg">
      <DialogHeader>
        <DialogTitle>{m.settings_bank_accounts_connect()}</DialogTitle>
        <DialogDescription>
          {m.settings_bank_accounts_connect_description()}
        </DialogDescription>
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
);
