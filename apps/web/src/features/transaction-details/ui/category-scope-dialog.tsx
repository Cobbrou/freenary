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
import type { ComponentProps } from "react";

import { m } from "@/paraglide/messages.js";

export const CategoryScopeDialog = ({
  finalFocus,
  merchant,
  onChoose,
  onDismiss,
  open,
}: {
  finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"];
  merchant: string;
  onChoose: (applyToMerchant: boolean) => void;
  onDismiss: () => void;
  open: boolean;
}) => (
  <Dialog
    alert
    onOpenChange={(next) => {
      if (!next) {
        onDismiss();
      }
    }}
    open={open}
  >
    <DialogContent finalFocus={finalFocus}>
      <DialogHeader>
        <DialogTitle>{m.budget_category_scope_title({ merchant })}</DialogTitle>
        <DialogDescription>
          {m.budget_category_scope_description({ merchant })}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter className="flex-col-reverse">
        <DialogClose render={<Button variant="tertiary" />}>
          {m.budget_category_scope_cancel()}
        </DialogClose>
        <Button onClick={() => onChoose(false)} variant="secondary">
          {m.budget_category_scope_only_this()}
        </Button>
        <Button onClick={() => onChoose(true)}>
          {m.budget_category_scope_all()}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
