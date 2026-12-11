import type { CategoryEntry } from "@freenary/api/lib/categories";
import type { ReactNode } from "react";

import { useCustomCategoryActions } from "../model/use-custom-category-actions";
import { CategoriesSectionView } from "./categories-section-view";
import { CategoryQuickCreateForm } from "./category-quick-create-form";
import { CustomCategoryDialog } from "./custom-category-dialog";

interface CategoriesSectionProps {
  categories: CategoryEntry[];
  isPending: boolean;
  loadError: ReactNode;
}

export const CategoriesSection = ({
  categories,
  isPending,
  loadError,
}: CategoriesSectionProps) => {
  const { deleteCategory, isDeleting, isMoving, moveCategory } =
    useCustomCategoryActions();

  return (
    <CategoriesSectionView
      categories={categories}
      isDeleting={isDeleting}
      isMoving={isMoving}
      isPending={isPending}
      loadError={loadError}
      onDelete={deleteCategory}
      onMove={moveCategory}
      renderCategoryDialog={(dialog) => <CustomCategoryDialog {...dialog} />}
      renderQuickCreate={(parentOptions) => (
        <CategoryQuickCreateForm parentOptions={parentOptions} />
      )}
    />
  );
};
