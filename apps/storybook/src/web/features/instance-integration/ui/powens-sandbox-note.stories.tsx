import preview from "#.storybook/preview";
import { PowensSandboxNote } from "@/features/instance-integration/ui/powens-sandbox-note";

const meta = preview.meta({
  component: PowensSandboxNote,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Powens sandbox note",
});

export const Default = meta.story({});
