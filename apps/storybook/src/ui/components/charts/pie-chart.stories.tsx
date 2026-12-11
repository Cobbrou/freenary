import { PieCenter } from "@freenary/ui/components/charts/pie-center";
import { PieChart } from "@freenary/ui/components/charts/pie-chart";
import { PieSlice } from "@freenary/ui/components/charts/pie-slice";
import { useState } from "react";

import preview from "#.storybook/preview";

import { spendingByCategory } from "./data";

const Donut = ({ innerRadius }: { innerRadius: number }) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <PieChart
      cornerRadius={4}
      data={spendingByCategory}
      hoverOffset={6}
      hoveredIndex={hovered}
      innerRadius={innerRadius}
      onHoverChange={setHovered}
      padAngle={0.02}
      size={220}
    >
      {spendingByCategory.map((slice, index) => (
        <PieSlice hoverEffect="grow" index={index} key={slice.label} />
      ))}
      {innerRadius > 0 ? <PieCenter /> : null}
    </PieChart>
  );
};

const meta = preview.meta({
  args: { innerRadius: 70 },
  component: Donut,
  title: "Organisms/Charts/Pie chart",
});

export const Doughnut = meta.story({});

export const Pie = meta.story({ args: { innerRadius: 0 } });
