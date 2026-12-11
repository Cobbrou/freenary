import { useState } from "react";
import type { ComponentProps } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import preview from "#.storybook/preview";
import { savedFilters } from "#src/web/features/transaction-list/fixtures";
import { SavedFiltersMenuView } from "@/features/transaction-list/ui/saved-filters-menu-view";

type Props = ComponentProps<typeof SavedFiltersMenuView>;

const ControlledMenu = ({ isOpen: initial, onOpenChange, ...props }: Props) => {
  const [isOpen, setIsOpen] = useState(initial);

  return (
    <SavedFiltersMenuView
      {...props}
      isOpen={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        onOpenChange(open);
      }}
    />
  );
};

const meta = preview.meta({
  args: {
    deletingId: null,
    filters: [{ field: "category", operator: "is", values: ["restaurants"] }],
    isListError: false,
    isListPending: false,
    isOpen: true,
    isSaving: false,
    onApply: fn(),
    onDelete: fn(),
    onOpenChange: fn(),
    onSave: fn(),
    savedFilters,
    search: "",
  },
  component: ControlledMenu,
  title: "App/Features/Transaction list/Saved filters menu",
});

export const Closed = meta.story({ args: { isOpen: false } });

export const List = meta.story({
  play: async ({ args, canvasElement, userEvent }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await body.findByText("Groceries"));
    await expect(args.onApply).toHaveBeenCalled();
  },
});

export const SaveCurrent = meta.story({
  play: async ({ args, canvasElement, userEvent }) => {
    const body = within(canvasElement.ownerDocument.body);
    const name = await body.findByPlaceholderText("Big grocery runs");

    await waitFor(() => expect(name).toHaveStyle({ pointerEvents: "auto" }));
    await userEvent.type(name, "Eating out");

    await userEvent.click(body.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalled();
  },
});

export const Empty = meta.story({ args: { savedFilters: [] } });

export const Loading = meta.story({
  args: { isListPending: true, savedFilters: [] },
});

export const Failed = meta.story({
  args: { isListError: true, savedFilters: [] },
});

export const Deleting = meta.story({ args: { deletingId: "big" } });

export const NothingToSave = meta.story({ args: { filters: [] } });
