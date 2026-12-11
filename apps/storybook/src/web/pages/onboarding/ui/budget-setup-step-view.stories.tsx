import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  categories,
  lines,
  renderCategoryPicker,
} from "#src/web/features/budget-profile/fixtures";
import { BudgetLineList } from "@/features/budget-profile/ui/budget-line-list";
import { BudgetSetupStepView } from "@/pages/onboarding/ui/budget-setup-step-view";

const editor = (
  <BudgetLineList
    addLine={fn()}
    categories={categories}
    currency="EUR"
    errors={new Map()}
    lines={lines}
    moveLine={fn()}
    removeLine={fn()}
    renderCategoryPicker={renderCategoryPicker}
    reorderLines={fn()}
    updateLine={fn()}
  />
);

const meta = preview.meta({
  args: {
    editor,
    hasValidLines: true,
    isBusy: false,
    isLoadError: false,
    isLoading: false,
    onBack: fn(),
    onFinish: fn(),
    onSave: fn(),
  },
  component: BudgetSetupStepView,
  decorators: [
    (Story) => (
      <div className="w-160">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Onboarding/Budget setup step",
});

export const Editing = meta.story({});

export const NothingToSave = meta.story({ args: { hasValidLines: false } });

export const Saving = meta.story({ args: { isBusy: true } });

export const Loading = meta.story({ args: { editor: null, isLoading: true } });

export const Failed = meta.story({ args: { editor: null, isLoadError: true } });
