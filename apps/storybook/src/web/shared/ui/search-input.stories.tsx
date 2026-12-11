import { useState } from "react";

import preview from "#.storybook/preview";
import { SearchInput } from "@/shared/ui/search-input";

const Search = ({ initial }: { initial: string }) => {
  const [query, setQuery] = useState(initial);

  return (
    <div className="w-80">
      <SearchInput
        onChange={setQuery}
        placeholder="Search banks"
        value={query}
      />
    </div>
  );
};

const meta = preview.meta({
  args: { initial: "" },
  component: Search,
  title: "App/Shared/Search input",
});

export const Empty = meta.story({});

export const Filled = meta.story({ args: { initial: "Boursorama" } });
