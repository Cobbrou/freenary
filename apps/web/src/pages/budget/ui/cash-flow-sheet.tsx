import { Button } from "@freenary/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@freenary/ui/components/sheet";
import { Tooltip } from "@freenary/ui/components/tooltip";
import { RiFullscreenLine } from "@remixicon/react";
import { useState } from "react";
import type { ComponentProps } from "react";

import type { CategorySelection } from "@/entities/category";
import { m } from "@/paraglide/messages.js";

import { CashFlowChart } from "./cash-flow-chart";

type CashFlowData = Omit<
  ComponentProps<typeof CashFlowChart>,
  "isFullyUnfolded" | "onSelect"
>;

interface CashFlowSheetProps {
  cashFlow: CashFlowData;
  onSelect: (selection: CategorySelection) => void;
}

export const CashFlowSheet = ({ cashFlow, onSelect }: CashFlowSheetProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Tooltip content={m.budget_cash_flow_expand()}>
        <Button
          aria-label={m.budget_cash_flow_expand()}
          onClick={() => setOpen(true)}
          size="icon-compact"
          type="button"
          variant="ghost"
        >
          <RiFullscreenLine />
        </Button>
      </Tooltip>
      <Sheet onOpenChange={setOpen} open={open}>
        <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-5xl">
          <SheetHeader>
            <SheetTitle>{m.budget_cash_flow_title()}</SheetTitle>
            <SheetDescription className="sr-only">
              {m.budget_cash_flow_expand()}
            </SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 p-4">
            <CashFlowChart
              {...cashFlow}
              isFullyUnfolded
              onSelect={(selection) => {
                setOpen(false);
                onSelect(selection);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
