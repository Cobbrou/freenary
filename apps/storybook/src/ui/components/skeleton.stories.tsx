import { Skeleton } from "@freenary/ui/components/skeleton";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Skeleton,
  title: "Atoms/Skeleton",
});

export const Line = meta.story({ args: { className: "h-4 w-48" } });

export const Row = meta.story({
  render: () => (
    <div className="flex w-72 items-center gap-3">
      <Skeleton className="size-8 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  ),
});
