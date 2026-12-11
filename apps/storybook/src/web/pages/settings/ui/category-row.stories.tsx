import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  CategoryRow,
  CategoryRowActions,
} from "@/pages/settings/ui/category-row";

import { RowList } from "../row-list";

type Entry = ComponentProps<typeof CategoryRow>["entry"];

const custom: Entry = {
  color: "pink",
  icon: "UsersIcon",
  isAssignable: true,
  isCustom: true,
  isGroup: false,
  key: "custom:babysitting",
  label: "Babysitting",
  parentKey: null,
  pickedColor: "pink",
  usageCount: 14,
};

const Row = ({
  entry,
  isDeleting,
  isMoving,
}: {
  entry: Entry;
  isDeleting: boolean;
  isMoving: boolean;
}) => (
  <RowList>
    {(registerItem) => (
      <CategoryRow
        entry={entry}
        fallbackLabel="Uncategorised"
        index={0}
        isDeleting={isDeleting}
        isMoving={isMoving}
        onDelete={fn()}
        onEdit={fn()}
        onMove={fn()}
        registerItem={registerItem}
      />
    )}
  </RowList>
);

const meta = preview.meta({
  args: { entry: custom, isDeleting: false, isMoving: false },
  component: Row,
  title: "App/Pages/Settings/Category row",
});

export const Custom = meta.story({});

export const Unused = meta.story({
  args: { entry: { ...custom, usageCount: 0 } },
});

export const Deleting = meta.story({ args: { isDeleting: true } });

export const Moving = meta.story({ args: { isMoving: true } });

export const Actions = meta.story({
  render: () => (
    <CategoryRowActions
      budgetLineCount={2}
      entry={custom}
      fallbackLabel="Uncategorised"
      isDeleting={false}
      isMoving={false}
      onDelete={fn()}
      onEdit={fn()}
      onMove={fn()}
      subcategoryCount={0}
    />
  ),
});
