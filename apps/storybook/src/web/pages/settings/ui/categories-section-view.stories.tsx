import type { CategoryEntry } from "@freenary/api/lib/categories";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { categories } from "#src/web/features/budget-profile/fixtures";
import { CategoriesSectionView } from "@/pages/settings/ui/categories-section-view";
import { CategoryQuickCreateFormView } from "@/pages/settings/ui/category-quick-create-form-view";
import { CustomCategoryDialogView } from "@/pages/settings/ui/custom-category-dialog-view";
import { SettingsLoadError } from "@/pages/settings/ui/settings-page-view";

const babysitting: CategoryEntry = {
  color: "pink",
  icon: "UsersIcon",
  isAssignable: true,
  isCustom: true,
  isGroup: false,
  key: "custom:babysitting",
  label: "Babysitting",
  parentKey: null,
  pickedColor: "pink",
  usageCount: 14,
};

const climbing: CategoryEntry = {
  ...babysitting,
  color: "green",
  icon: "BriefcaseIcon",
  key: "custom:climbing",
  label: "Climbing gym",
  parentKey: "leisure",
  pickedColor: "green",
  usageCount: 6,
};

const meta = preview.meta({
  args: {
    categories: [...categories, babysitting, climbing],
    isDeleting: false,
    isMoving: false,
    isPending: false,
    loadError: null,
    onDelete: fn(),
    onMove: fn(),
    renderCategoryDialog: (dialog) => (
      <CustomCategoryDialogView {...dialog} isSaving={false} onSave={fn()} />
    ),
    renderQuickCreate: (parentOptions) => (
      <CategoryQuickCreateFormView
        isSaving={false}
        onSave={fn()}
        parentOptions={parentOptions}
      />
    ),
  },
  component: CategoriesSectionView,
  title: "App/Pages/Settings/Categories section",
});

export const Categories = meta.story({});

export const NewCategory = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /new category/iu })
    );
  },
});

export const NoCategories = meta.story({ args: { categories: [] } });

export const Loading = meta.story({
  args: { categories: [], isPending: true },
});

export const LoadFailed = meta.story({
  args: { loadError: <SettingsLoadError isRetrying={false} onRetry={fn()} /> },
});
