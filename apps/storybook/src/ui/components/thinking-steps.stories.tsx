import {
  ThinkingStep,
  ThinkingStepDetails,
  ThinkingSteps,
  ThinkingStepsContent,
  ThinkingStepsHeader,
  ThinkingStepSource,
  ThinkingStepSources,
} from "@freenary/ui/components/thinking-steps";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { children: null, defaultOpen: true },
  component: ThinkingSteps,
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <ThinkingSteps {...args}>
      <ThinkingStepsHeader meta="4 steps">
        Looked at your March spending
      </ThinkingStepsHeader>
      <ThinkingStepsContent>
        <ThinkingStep
          icon="search"
          label="Searched transactions"
          status="complete"
        >
          <ThinkingStepSources>
            <ThinkingStepSource color="blue">
              Current account
            </ThinkingStepSource>
            <ThinkingStepSource color="green">Credit card</ThinkingStepSource>
          </ThinkingStepSources>
        </ThinkingStep>
        <ThinkingStep
          description="64 transactions between 1 and 31 March"
          label="Grouped by category"
          status="complete"
        />
        <ThinkingStep
          label="Compared with February"
          status={args.running ? "active" : "complete"}
        >
          <ThinkingStepDetails
            details={["Groceries −8%", "Transport +29%", "Restaurants +4%"]}
            summary="3 categories changed"
          />
        </ThinkingStep>
        <ThinkingStep
          isLast
          label="Wrote the answer"
          status={args.running ? "upcoming" : "complete"}
        />
      </ThinkingStepsContent>
    </ThinkingSteps>
  ),
  title: "Organisms/Thinking steps",
});

export const Done = meta.story({});

export const Running = meta.story({ args: { running: true } });

export const Collapsed = meta.story({ args: { defaultOpen: false } });
