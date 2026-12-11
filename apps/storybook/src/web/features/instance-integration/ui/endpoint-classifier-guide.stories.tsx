import preview from "#.storybook/preview";
import { EndpointClassifierGuide } from "@/features/instance-integration/ui/endpoint-classifier-guide";

const meta = preview.meta({
  component: EndpointClassifierGuide,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Endpoint classifier guide",
});

export const Default = meta.story({});

export const Expanded = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("More details"));
  },
});
