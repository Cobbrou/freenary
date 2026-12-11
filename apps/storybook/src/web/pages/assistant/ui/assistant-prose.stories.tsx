import preview from "#.storybook/preview";
import { AssistantProse } from "@/pages/assistant/ui/assistant-prose";

const meta = preview.meta({
  args: {
    children: [
      "In November you spent **€1,834.20**.",
      "",
      "- Daily living: €820.50",
      "- Housing: €700.00",
      "- Eating out: €313.70",
      "",
      "| Group | October | November |",
      "| --- | ---: | ---: |",
      "| Eating out | €352.10 | €313.70 |",
      "",
      "Eating out fell by about `11%`.",
    ].join("\n"),
  },
  component: AssistantProse,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant prose",
});

export const Markdown = meta.story({});
