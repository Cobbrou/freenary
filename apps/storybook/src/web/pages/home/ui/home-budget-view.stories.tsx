import preview from "#.storybook/preview";
import {
  failed,
  loading,
  monthBudget,
  ready,
} from "#src/web/widgets/dashboard/fixtures";
import { HomeBudgetView } from "@/pages/home/ui/home-budget-view";

const meta = preview.meta({
  args: { query: ready(monthBudget) },
  component: HomeBudgetView,
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Home/Budget",
});

export const Budget = meta.story({});

export const NoPlan = meta.story({
  args: { query: ready({ ...monthBudget, categories: [], hasPlan: false }) },
});

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
