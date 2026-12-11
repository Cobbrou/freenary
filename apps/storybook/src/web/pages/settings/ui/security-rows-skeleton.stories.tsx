import preview from "#.storybook/preview";
import { SecurityRowsSkeleton } from "@/pages/settings/ui/security-rows-skeleton";

const meta = preview.meta({
  args: { loadingLabel: "Loading sessions", rows: 3 },
  component: SecurityRowsSkeleton,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Settings/Security rows skeleton",
});

export const ThreeRows = meta.story({});

export const OneRow = meta.story({ args: { rows: 1 } });
