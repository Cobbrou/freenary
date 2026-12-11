import preview from "#.storybook/preview";
import { BudgetProfilePreview } from "@/pages/settings/ui/budget-profile-preview";

import { categories, lines } from "../../../features/budget-profile/fixtures";

const meta = preview.meta({
  args: { categories, currency: "EUR", isPending: false, lines },
  component: BudgetProfilePreview,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Settings/Budget profile preview",
});

export const Lines = meta.story({});

export const Loading = meta.story({
  args: { currency: undefined, isPending: true },
});

export const NoLines = meta.story({ args: { lines: [] } });
