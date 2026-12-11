import type { EditedCustomCategory } from "../model/custom-category-form";
import { useSaveCustomCategory } from "../model/use-custom-category-form";
import type { CategoryParentOption } from "./category-parent-select";
import { CustomCategoryDialogView } from "./custom-category-dialog-view";

interface CustomCategoryDialogProps {
  edited: EditedCustomCategory | null;
  onCreated?: (key: string) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  parentOptions: CategoryParentOption[];
}

export const CustomCategoryDialog = ({
  edited,
  onCreated,
  onOpenChange,
  open,
  parentOptions,
}: CustomCategoryDialogProps) => {
  const { isSaving, save } = useSaveCustomCategory({
    edited,
    onCreated,
    onDone: () => onOpenChange(false),
  });

  return (
    <CustomCategoryDialogView
      edited={edited}
      isSaving={isSaving}
      onOpenChange={onOpenChange}
      onSave={save}
      open={open}
      parentOptions={parentOptions}
    />
  );
};
