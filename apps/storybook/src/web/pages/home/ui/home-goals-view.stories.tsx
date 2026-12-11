import preview from "#.storybook/preview";
import { goals } from "#src/web/entities/savings-goal/fixtures";
import { failed, loading, ready } from "#src/web/widgets/dashboard/fixtures";
import { HomeGoalsView } from "@/pages/home/ui/home-goals-view";

const meta = preview.meta({
  args: { goals: ready({ currency: "EUR", goals }) },
  component: HomeGoalsView,
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Home/Goals",
});

export const Goals = meta.story({});

export const NoGoal = meta.story({
  args: { goals: ready({ currency: "EUR", goals: [] }) },
});

export const Loading = meta.story({ args: { goals: loading() } });

export const Failed = meta.story({ args: { goals: failed() } });
