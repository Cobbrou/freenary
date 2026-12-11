import preview from "#.storybook/preview";
import { MoreSheetPreferences } from "@/app/shell/more-sheet-preferences";

const meta = preview.meta({
  component: MoreSheetPreferences,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  title: "App/Shell/More sheet preferences",
});

export const Default = meta.story({});
