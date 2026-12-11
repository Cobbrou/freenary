import preview from "#.storybook/preview";
import { StaleRegion } from "@/shared/ui/stale-region";

const meta = preview.meta({
  args: {
    children: (
      <ul className="flex w-72 flex-col gap-2 rounded-lg border p-4 text-sm">
        <li>Carrefour · €112.40</li>
        <li>SNCF Connect · €64.00</li>
        <li>Le Comptoir · €38.50</li>
      </ul>
    ),
    isStale: false,
  },
  component: StaleRegion,
  title: "App/Shared/Stale region",
});

export const Fresh = meta.story({});

export const Stale = meta.story({ args: { isStale: true } });
