import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@freenary/ui/components/alert-dialog";
import type { ComponentProps } from "react";

import { m } from "@/paraglide/messages.js";

export const CategoryScopeDialog = ({
  finalFocus,
  merchant,
  onChoose,
  onDismiss,
  open,
}: {
  finalFocus?: ComponentProps<typeof AlertDialogContent>["finalFocus"];
  merchant: string;
  onChoose: (applyToMerchant: boolean) => void;
  onDismiss: () => void;
  open: boolean;
}) => (
  <AlertDialog
    onOpenChange={(next) => {
      if (!next) {
        onDismiss();
      }
    }}
    open={open}
  >
    <AlertDialogContent finalFocus={finalFocus}>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {m.budget_category_scope_title({ merchant })}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {m.budget_category_scope_description({ merchant })}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter className="sm:flex-col-reverse sm:justify-start">
        <AlertDialogCancel>
          {m.budget_category_scope_cancel()}
        </AlertDialogCancel>
        <AlertDialogAction onClick={() => onChoose(false)} variant="secondary">
          {m.budget_category_scope_only_this()}
        </AlertDialogAction>
        <AlertDialogAction onClick={() => onChoose(true)}>
          {m.budget_category_scope_all()}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
