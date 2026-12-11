import { AreaChart } from "@freenary/ui/components/charts/area-chart";
import { PatternArea } from "@freenary/ui/components/charts/pattern-area";
import {
  PatternCircles,
  PatternHexagons,
  PatternLines,
  PatternWaves,
} from "@freenary/ui/components/charts/patterns";

import preview from "#.storybook/preview";

import { monthlyCashFlow } from "./data";

const Swatch = ({
  children,
  id,
}: {
  children: React.ReactNode;
  id: string;
}) => (
  <svg aria-label={id} height={80} role="img" width={80}>
    <defs>{children}</defs>
    <rect fill={`url(#${id})`} height={80} rx={8} width={80} />
  </svg>
);

const meta = preview.meta({
  component: PatternLines,
  title: "Organisms/Charts/Patterns",
});

export const Fills = meta.story({
  render: () => (
    <div className="text-foreground flex gap-3">
      <Swatch id="lines">
        <PatternLines height={8} id="lines" stroke="currentColor" width={8} />
      </Swatch>
      <Swatch id="circles">
        <PatternCircles
          fill="currentColor"
          height={10}
          id="circles"
          width={10}
        />
      </Swatch>
      <Swatch id="hexagons">
        <PatternHexagons
          height={12}
          id="hexagons"
          size={8}
          stroke="currentColor"
        />
      </Swatch>
      <Swatch id="waves">
        <PatternWaves height={8} id="waves" stroke="currentColor" width={16} />
      </Swatch>
    </div>
  ),
});

export const PatternedArea = meta.story({
  render: () => (
    <div className="w-144">
      <AreaChart data={monthlyCashFlow}>
        <PatternLines
          height={6}
          id="savings-lines"
          stroke="var(--chart-green)"
          width={6}
        />
        <PatternArea dataKey="savings" fill="url(#savings-lines)" />
      </AreaChart>
    </div>
  ),
});
