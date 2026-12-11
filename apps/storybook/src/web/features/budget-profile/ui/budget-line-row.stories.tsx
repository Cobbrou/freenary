import { Reorder } from "motion/react";
import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { budgetableCategories } from "@/features/budget-profile/model/budget-categories";
import type { EditorLine } from "@/features/budget-profile/model/use-budget-profile-editor";
import { BudgetLineRow } from "@/features/budget-profile/ui/budget-line-row";

import { categories, lines, renderCategoryPicker } from "../fixtures";

const [rent] = lines;

const EditableBudgetLine = ({
  error,
  initial,
  onMove,
  onRemove,
}: {
  error?: string;
  initial: EditorLine;
  onMove: (id: string, direction: "down" | "up") => void;
  onRemove: (id: string) => void;
}) => {
  const [line, setLine] = useState(initial);

  return (
    <Reorder.Group as="div" axis="y" onReorder={() => null} values={[line]}>
      <BudgetLineRow
        categories={budgetableCategories(categories)}
        currency="EUR"
        error={error}
        line={line}
        onMove={onMove}
        onRemove={onRemove}
        renderCategoryPicker={renderCategoryPicker}
        onUpdate={(_id, patch) =>
          setLine((previous) => ({ ...previous, ...patch }))
        }
      />
    </Reorder.Group>
  );
};

const meta = preview.meta({
  args: {
    initial: rent ?? {
      amountInput: "",
      categoryKey: "",
      id: "empty",
      label: "",
    },
    onMove: fn(),
    onRemove: fn(),
  },
  component: EditableBudgetLine,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Budget profile/Budget line row",
});

export const Filled = meta.story({});

export const Blank = meta.story({
  args: {
    initial: { amountInput: "", categoryKey: "", id: "blank", label: "" },
  },
});

export const WithError = meta.story({
  args: { error: "Enter an amount above zero" },
});
