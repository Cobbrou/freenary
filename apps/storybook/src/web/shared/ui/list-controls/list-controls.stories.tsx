import { useState } from "react";

import preview from "#.storybook/preview";
import {
  ClearFiltersButton,
  ListFilterBar,
  ListFilterChip,
  ListFilterChips,
  ListSearchInput,
  ListSortToggle,
} from "@/shared/ui/list-controls/list-controls";

const sorts = [
  { label: "Newest", value: "newest" },
  { label: "Largest", value: "largest" },
] as const;

const GoalControls = ({ initialChips }: { initialChips: string[] }) => {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"newest" | "largest">("newest");
  const [chips, setChips] = useState(initialChips);

  return (
    <div className="flex w-144 flex-col gap-2">
      <ListFilterBar>
        <ListSearchInput
          onChange={setQuery}
          placeholder="Search goals"
          value={query}
        />
        <ListSortToggle
          label="Sort goals"
          onChange={setSort}
          options={sorts}
          value={sort}
        />
        {chips.length > 0 ? (
          <ClearFiltersButton onClear={() => setChips([])} />
        ) : null}
      </ListFilterBar>
      <ListFilterChips>
        {(position) =>
          chips.map((chip, index) => (
            <ListFilterChip
              key={chip}
              label={chip}
              onRemove={() =>
                setChips((current) => current.filter((label) => label !== chip))
              }
              position={position(index)}
              truncate
            />
          ))
        }
      </ListFilterChips>
    </div>
  );
};

const meta = preview.meta({
  args: { initialChips: ["Active", "Holiday savings", "Due before December"] },
  component: GoalControls,
  title: "App/Shared/List controls",
});

export const WithFilters = meta.story({});

export const NoFilters = meta.story({ args: { initialChips: [] } });
