import { Button } from "@freenary/ui/components/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@freenary/ui/components/sheet";

import preview from "#.storybook/preview";

const CashFlowSheet = ({
  defaultOpen,
  side,
}: {
  defaultOpen?: boolean;
  side?: "top" | "right" | "bottom" | "left";
}) => (
  <Sheet defaultOpen={defaultOpen}>
    <SheetTrigger render={<Button variant="tertiary" />}>
      Expand cash flow
    </SheetTrigger>
    <SheetContent side={side}>
      <SheetHeader>
        <SheetTitle>Cash flow</SheetTitle>
        <SheetDescription>
          Where March’s money came from and went.
        </SheetDescription>
      </SheetHeader>
      <div className="text-muted-foreground flex-1 p-4 text-sm">
        Income €3,200 · Spending €2,140 · Saved €1,060
      </div>
      <SheetFooter>
        <SheetClose render={<Button variant="secondary" />}>Close</SheetClose>
      </SheetFooter>
    </SheetContent>
  </Sheet>
);

const meta = preview.meta({
  component: CashFlowSheet,
  title: "Organisms/Sheet",
});

export const Closed = meta.story({});

export const Right = meta.story({ args: { defaultOpen: true } });

export const Left = meta.story({ args: { defaultOpen: true, side: "left" } });

export const Bottom = meta.story({
  args: { defaultOpen: true, side: "bottom" },
});
