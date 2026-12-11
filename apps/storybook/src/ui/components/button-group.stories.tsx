import { Button } from "@freenary/ui/components/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from "@freenary/ui/components/button-group";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: ButtonGroup,
  title: "Molecules/Button group",
});

export const Horizontal = meta.story({
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="tertiary">Previous</Button>
      <Button variant="tertiary">Today</Button>
      <Button variant="tertiary">Next</Button>
    </ButtonGroup>
  ),
});

export const Vertical = meta.story({
  ...Horizontal.input,
  args: { orientation: "vertical" },
});

export const WithTextAndSeparator = meta.story({
  render: () => (
    <ButtonGroup>
      <ButtonGroupText>March 2026</ButtonGroupText>
      <ButtonGroupSeparator />
      <Button variant="secondary">Export</Button>
    </ButtonGroup>
  ),
});
