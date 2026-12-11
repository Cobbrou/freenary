import preview from "#.storybook/preview";
import { emptySankey, monthSankey } from "#src/web/pages/home/fixtures";
import { failed, loading, ready } from "#src/web/widgets/dashboard/fixtures";
import { HomeMoneyFlowView } from "@/pages/home/ui/home-money-flow-view";

const meta = preview.meta({
  args: { query: ready(monthSankey) },
  component: HomeMoneyFlowView,
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Home/Money flow",
});

export const Flow = meta.story({});

export const NoIncome = meta.story({ args: { query: ready(emptySankey) } });

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
