import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@freenary/ui/components/item";

import preview from "#.storybook/preview";

import { RowList } from "../row-list";

const rows = [
  { description: "Signed in 3 days ago", title: "Safari on macOS" },
  { description: "Signed in last week", title: "Firefox on Linux" },
  { description: "Signed in last month", title: "Freenary on iPhone" },
];

const HoverRow = ({
  description,
  index,
  registerItem,
  title,
}: {
  description: string;
  index: number;
  registerItem: (index: number, element: HTMLElement | null) => void;
  title: string;
}) => (
  <Item
    ref={(element) => registerItem(index, element)}
    render={<li />}
    size="sm"
    variant="outline"
  >
    <ItemContent>
      <ItemTitle>{title}</ItemTitle>
      <ItemDescription>{description}</ItemDescription>
    </ItemContent>
  </Item>
);

const Rows = () => (
  <RowList>
    {(registerItem) =>
      rows.map((row, index) => (
        <HoverRow
          {...row}
          index={index}
          key={row.title}
          registerItem={registerItem}
        />
      ))
    }
  </RowList>
);

const meta = preview.meta({
  component: Rows,
  title: "App/Pages/Settings/Settings row list",
});

export const ThreeRows = meta.story({});
