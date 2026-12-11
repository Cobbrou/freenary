import { ScrollArea } from "@freenary/ui/components/scroll-area";

import preview from "#.storybook/preview";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const meta = preview.meta({
  component: ScrollArea,
  title: "Atoms/Scroll area",
});

export const Vertical = meta.story({
  render: (args) => (
    <ScrollArea
      {...args}
      className="h-48 w-56 rounded-md border"
      viewportClassName="p-3"
    >
      <ul className="flex flex-col gap-2 text-sm">
        {months.map((month) => (
          <li key={month}>{month}</li>
        ))}
      </ul>
    </ScrollArea>
  ),
});

export const Horizontal = meta.story({
  render: () => (
    <ScrollArea
      className="w-72 rounded-md border"
      orientation="horizontal"
      viewportClassName="p-3"
    >
      <div className="flex w-max gap-3 text-sm">
        {months.map((month) => (
          <span className="bg-muted rounded-md px-3 py-1" key={month}>
            {month}
          </span>
        ))}
      </div>
    </ScrollArea>
  ),
});
