import {
  Combobox,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  comboboxItemLabel,
  comboboxItemValue,
} from "@freenary/ui/components/combobox";
import { useState } from "react";

import preview from "#.storybook/preview";

const categories = [
  { label: "Groceries", value: "groceries" },
  { label: "Restaurants", value: "restaurants" },
  { label: "Rent", value: "rent" },
  { label: "Transport", value: "transport" },
  { label: "Utilities", value: "utilities" },
];

const CategoryCombobox = ({ initial }: { initial: string }) => {
  const [category, setCategory] = useState(initial);

  return (
    <Combobox items={categories} onValueChange={setCategory} value={category}>
      <ComboboxInput
        aria-label="Category"
        className="w-56"
        placeholder="Pick a category"
      />
      <ComboboxContent align="start">
        <ComboboxEmpty>No category matches</ComboboxEmpty>
        <ComboboxList>
          {(item) => (
            <ComboboxItem
              key={comboboxItemValue(item)}
              value={comboboxItemValue(item)}
            >
              {comboboxItemLabel(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};

const TagCombobox = () => {
  const [tags, setTags] = useState(["groceries", "rent"]);
  const [created, setCreated] = useState(categories);

  return (
    <Combobox
      createLabel={(query) => `Create "${query}"`}
      items={created}
      multiple
      onCreate={(query) => {
        const tag = { label: query, value: query.toLowerCase() };
        setCreated((current) => [...current, tag]);

        return tag;
      }}
      onValueChange={setTags}
      value={tags}
    >
      <ComboboxChips
        aria-label="Tags"
        className="w-80"
        placeholder="Add tags"
      />
      <ComboboxContent align="start">
        <ComboboxEmpty>No tag matches</ComboboxEmpty>
        <ComboboxList>
          {(item) => (
            <ComboboxItem
              key={comboboxItemValue(item)}
              value={comboboxItemValue(item)}
            >
              {comboboxItemLabel(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};

const meta = preview.meta({
  args: { initial: "rent" },
  component: CategoryCombobox,
  title: "Molecules/Combobox",
});

export const Single = meta.story({});

export const Empty = meta.story({ args: { initial: "" } });

export const Typing = meta.story({
  args: { initial: "" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("combobox", { name: "Category" }),
      "re"
    );
  },
});

export const Multiple = meta.story({ render: () => <TagCombobox /> });
