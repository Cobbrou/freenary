import { Button } from "@freenary/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import { defaultIcons } from "@freenary/ui/lib/icon-context";

import preview from "#.storybook/preview";

const SearchIcon = defaultIcons.search;

const meta = preview.meta({
  component: Empty,
  title: "Molecules/Empty",
});

export const Default = meta.story({
  render: () => (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchIcon />
        </EmptyMedia>
        <EmptyTitle>No transactions</EmptyTitle>
        <EmptyDescription>
          Nothing matches these filters. Try a wider date range.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
});

export const WithAction = meta.story({
  render: () => (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>No budgets yet</EmptyTitle>
        <EmptyDescription>Set a monthly limit for a category.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button>Create a budget</Button>
      </EmptyContent>
    </Empty>
  ),
});
