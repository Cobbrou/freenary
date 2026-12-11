import { AskUserQuestions } from "@freenary/ui/components/ask-user-questions";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: {
    questions: [
      {
        id: "goal",
        options: [
          { description: "A buffer for surprises", title: "Emergency fund" },
          { description: "Somewhere sunny in August", title: "Holiday" },
          { description: "A deposit within five years", title: "Home" },
        ],
        title: "What are you saving for?",
      },
      {
        allowOther: true,
        id: "categories",
        multiSelect: true,
        options: [
          { title: "Groceries" },
          { title: "Restaurants" },
          { title: "Transport" },
        ],
        title: "Which categories should I watch?",
      },
      {
        freeText: true,
        freeTextPlaceholder: "e.g. 300",
        id: "amount",
        skippable: true,
        title: "How much can you put aside each month?",
      },
    ],
  },
  component: AskUserQuestions,
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Ask user questions",
});

export const FirstQuestion = meta.story({});

export const MultiSelect = meta.story({ args: { defaultCurrentIndex: 1 } });

export const FreeText = meta.story({ args: { defaultCurrentIndex: 2 } });
