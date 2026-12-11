import {
  ToggleGroup,
  ToggleGroupItem,
} from "@freenary/ui/components/toggle-group";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: ToggleGroup,
  render: (args) => (
    <ToggleGroup {...args} defaultValue={["month"]}>
      <ToggleGroupItem value="week">Week</ToggleGroupItem>
      <ToggleGroupItem value="month">Month</ToggleGroupItem>
      <ToggleGroupItem value="year">Year</ToggleGroupItem>
    </ToggleGroup>
  ),
  title: "Molecules/Toggle group",
});

export const Default = meta.story({});

export const Outline = meta.story({ args: { variant: "outline" } });

export const Vertical = meta.story({ args: { orientation: "vertical" } });
