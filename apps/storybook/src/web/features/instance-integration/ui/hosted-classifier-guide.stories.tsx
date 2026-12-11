import preview from "#.storybook/preview";
import {
  JevGuide,
  SubqSnapGuide,
} from "@/features/instance-integration/ui/hosted-classifier-guide";

const meta = preview.meta({
  component: JevGuide,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Hosted classifier guide",
});

export const Jev = meta.story({});

export const SubqSnap = meta.story({ render: () => <SubqSnapGuide /> });
