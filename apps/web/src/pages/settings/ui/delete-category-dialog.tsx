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
import { SizeProvider } from "@freenary/ui/lib/size-context";
import { RiDeleteBinLine } from "@remixicon/react";

import { m } from "@/paraglide/messages.js";

interface DeleteCategoryDialogProps {
  fallbackLabel: string;
  isDeleting: boolean;
  label: string;
  onConfirm: () => void;
  subcategoryCount: number;
  usageCount: number;
}

export const DeleteCategoryDialog = ({
  fallbackLabel,
  isDeleting,
  label,
  onConfirm,
  subcategoryCount,
  usageCount,
}: DeleteCategoryDialogProps) => {
  const deleteImpactDescription =
    usageCount > 0
      ? m.settings_category_delete_reassign({
          count: usageCount,
          fallback: fallbackLabel,
        })
      : m.settings_category_delete_unused({ label });

  return (
    <Dialog alert>
      <DialogTrigger render={<Button size="icon-compact" variant="ghost" />}>
        <RiDeleteBinLine />
        <span className="sr-only">
          {m.settings_category_delete_action({ label })}
        </span>
      </DialogTrigger>
      <DialogContent>
        <SizeProvider size="compact">
          <DialogHeader>
            <DialogTitle>
              {m.settings_category_delete_title({ label })}
            </DialogTitle>
            <DialogDescription>{deleteImpactDescription}</DialogDescription>
            {subcategoryCount > 0 ? (
              <DialogDescription>
                {m.settings_category_delete_subcategories({
                  count: subcategoryCount,
                })}
              </DialogDescription>
            ) : null}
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
              {m.settings_category_delete_confirm()}
            </Button>
          </DialogFooter>
        </SizeProvider>
      </DialogContent>
    </Dialog>
  );
};
