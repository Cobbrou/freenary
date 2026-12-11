import { FluidHoverHighlight } from "@freenary/ui/components/fluid-hover-highlight";
import { useFluidHover } from "@freenary/ui/hooks/use-fluid-hover";
import { useRef } from "react";

import preview from "#.storybook/preview";

const rows = ["Groceries", "Restaurants", "Rent", "Transport"];

const HoverList = () => {
  const listRef = useRef<HTMLUListElement>(null);
  const hover = useFluidHover(listRef);

  return (
    <ul
      className="relative flex w-64 flex-col"
      ref={listRef}
      {...hover.handlers}
    >
      <FluidHoverHighlight className="bg-muted rounded-md" hover={hover} />
      {rows.map((row, index) => (
        <li
          className="relative px-3 py-2 text-sm"
          key={row}
          ref={(element) => hover.registerItem(index, element)}
        >
          {row}
        </li>
      ))}
    </ul>
  );
};

const meta = preview.meta({
  component: HoverList,
  title: "Atoms/Fluid hover highlight",
});

export const List = meta.story({});

export const Hovered = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByText("Rent"));
  },
});
