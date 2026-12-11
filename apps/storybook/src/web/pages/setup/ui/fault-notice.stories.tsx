import preview from "#.storybook/preview";
import { FaultNotice } from "@/pages/setup/ui/fault-notice";

const meta = preview.meta({
  args: { detail: "BETTER_AUTH_SECRET is shorter than 32 characters." },
  component: FaultNotice,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Setup/Fault notice",
});

export const Default = meta.story({});
