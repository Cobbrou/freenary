import { useState } from "react";

import { useSaveCustomCategory } from "../model/use-custom-category-form";
import type { CategoryParentOption } from "./category-parent-select";
import { CategoryQuickCreateFormView } from "./category-quick-create-form-view";

export const CategoryQuickCreateForm = ({
  parentOptions,
}: {
  parentOptions: CategoryParentOption[];
}) => {
  const [formKey, setFormKey] = useState(0);
  const { isSaving, save } = useSaveCustomCategory({
    edited: null,
    onDone: () => setFormKey((key) => key + 1),
  });

  return (
    <CategoryQuickCreateFormView
      isSaving={isSaving}
      key={formKey}
      onSave={save}
      parentOptions={parentOptions}
    />
  );
};
