import { Button } from "@freenary/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@freenary/ui/components/popover";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Popover,
  render: (args) => (
    <Popover {...args}>
      <PopoverTrigger render={<Button variant="tertiary" />}>
        Saved filters
      </PopoverTrigger>
      <PopoverContent align="start">
        <PopoverHeader>
          <PopoverTitle>Saved filters</PopoverTitle>
          <PopoverDescription>
            Reuse a search you run often, like large card payments.
          </PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
  title: "Molecules/Popover",
});

export const Closed = meta.story({});

export const Open = meta.story({ args: { defaultOpen: true } });
