import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import type { EditorLine } from "@/features/budget-profile/model/use-budget-profile-editor";
import { BudgetLineList } from "@/features/budget-profile/ui/budget-line-list";

import { categories, lines, renderCategoryPicker } from "../fixtures";

const moved = (current: EditorLine[], id: string, direction: "down" | "up") => {
  const from = current.findIndex((line) => line.id === id);
  const to = direction === "up" ? from - 1 : from + 1;
  const line = current[from];

  if (line === undefined || to < 0 || to >= current.length) {
    return current;
  }

  const next = current.filter((entry) => entry.id !== id);

  next.splice(to, 0, line);

  return next;
};

const EditableBudgetLines = ({
  errors,
  initial,
  onCreateCategory,
}: {
  errors: Map<string, string>;
  initial: EditorLine[];
  onCreateCategory?: (lineId: string) => void;
}) => {
  const [current, setCurrent] = useState(initial);

  return (
    <BudgetLineList
      addLine={() =>
        setCurrent((previous) => [
          ...previous,
          {
            amountInput: "",
            categoryKey: "",
            id: `line-${previous.length + 1}`,
            label: "",
          },
        ])
      }
      categories={categories}
      currency="EUR"
      errors={errors}
      lines={current}
      moveLine={(id, direction) =>
        setCurrent((previous) => moved(previous, id, direction))
      }
      onCreateCategory={onCreateCategory}
      removeLine={(id) =>
        setCurrent((previous) => previous.filter((line) => line.id !== id))
      }
      renderCategoryPicker={renderCategoryPicker}
      reorderLines={setCurrent}
      updateLine={(id, patch) =>
        setCurrent((previous) =>
          previous.map((line) =>
            line.id === id ? { ...line, ...patch } : line
          )
        )
      }
    />
  );
};

const meta = preview.meta({
  args: { errors: new Map(), initial: lines, onCreateCategory: fn() },
  component: EditableBudgetLines,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Budget profile/Budget line list",
});

export const Lines = meta.story({});

export const Empty = meta.story({ args: { initial: [] } });

export const WithErrors = meta.story({
  args: { errors: new Map([["groceries", "Enter an amount above zero"]]) },
});

export const AddingALine = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add a line" }));
  },
});
