import { Button } from "@freenary/ui/components/button";
import { RotateCcwIcon } from "kubai-icons-react/line";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

export const TransactionCategoryPicker = ({
  children,
  isOverridden,
  onReset,
}: {
  children: ReactNode;
  isOverridden: boolean;
  onReset: () => void;
}) => (
  <div className="flex items-center gap-1">
    {children}

    {isOverridden ? (
      <Button onClick={onReset} size="icon-compact" variant="ghost">
        <RotateCcwIcon />
        <span className="sr-only">{m.budget_category_reset()}</span>
      </Button>
    ) : null}
  </div>
);
