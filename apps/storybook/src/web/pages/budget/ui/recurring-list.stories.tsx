import { useMemo, useState } from "react";

import preview from "#.storybook/preview";
import type { RecurrenceKind } from "@/pages/budget/model/recurring";
import {
  EMPTY_RECURRING_FILTER,
  groupRecurringItems,
} from "@/pages/budget/model/recurring-filters";
import type { RecurringFilter } from "@/pages/budget/model/recurring-filters";
import type { RecurringSortMode } from "@/pages/budget/model/search";
import { RecurringList } from "@/pages/budget/ui/recurring-list";

import { recurring, today } from "../fixtures";

const FilterableRecurringList = ({
  isError,
  isPending,
}: {
  isError: boolean;
  isPending: boolean;
}) => {
  const [filter, setFilter] = useState<RecurringFilter>(EMPTY_RECURRING_FILTER);
  const [kind, setKind] = useState<RecurrenceKind>("fixed");
  const [sort, setSort] = useState<RecurringSortMode>("next");
  const groups = useMemo(
    () =>
      groupRecurringItems(recurring.items, filter, sort, recurring.currency),
    [filter, sort]
  );

  return (
    <RecurringList
      asOf={today}
      currency={recurring.currency}
      filter={filter}
      groups={groups}
      isError={isError}
      isPending={isPending}
      kind={kind}
      onAmountChange={(amount) =>
        setFilter((previous) => ({ ...previous, amount }))
      }
      onCategoriesChange={(categories) =>
        setFilter((previous) => ({ ...previous, categories }))
      }
      onClearFilters={() => setFilter(EMPTY_RECURRING_FILTER)}
      onConfidencesChange={(confidences) =>
        setFilter((previous) => ({ ...previous, confidences }))
      }
      onFrequenciesChange={(frequencies) =>
        setFilter((previous) => ({ ...previous, frequencies }))
      }
      onKindChange={setKind}
      onSearchChange={(search) =>
        setFilter((previous) => ({ ...previous, search }))
      }
      onSortChange={setSort}
      search={filter.search}
      sort={sort}
    />
  );
};

const meta = preview.meta({
  args: { isError: false, isPending: false },
  component: FilterableRecurringList,
  decorators: [
    (Story) => (
      <div className="w-224">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Recurring list",
});

export const Recurring = meta.story({});

export const Searching = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "net");
  },
});

export const Loading = meta.story({ args: { isPending: true } });

export const Failed = meta.story({ args: { isError: true } });
