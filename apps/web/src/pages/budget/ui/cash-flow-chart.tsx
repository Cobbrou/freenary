import { Button } from "@freenary/ui/components/button";
import { useCallback, useMemo, useState } from "react";

import type { CategorySelection } from "@/entities/category";
import { m } from "@/paraglide/messages.js";
import { formatCurrency } from "@/shared/lib/format-currency";
import { SankeyChart } from "@/shared/ui/sankey-chart";

import {
  isFoldedNodeId,
  selectionOfNodeId,
  toCashFlowSankey,
} from "../model/cash-flow-sankey";
import type { CashFlowData } from "../model/cash-flow-sankey";

interface CashFlowChartProps extends CashFlowData {
  currency: string;
  isFullyUnfolded?: boolean;
  onSelect?: (selection: CategorySelection) => void;
}

const NOTHING_UNFOLDED: ReadonlySet<string> = new Set();

export const CashFlowChart = ({
  currency,
  groups,
  incomeNodes,
  isFullyUnfolded = false,
  moneyLeft,
  onSelect,
  totalIncome,
}: CashFlowChartProps) => {
  const [unfolded, setUnfolded] = useState(NOTHING_UNFOLDED);

  const flow = useMemo(
    () =>
      toCashFlowSankey(
        { groups, incomeNodes, moneyLeft, totalIncome },
        isFullyUnfolded ? "all" : unfolded
      ),
    [groups, incomeNodes, isFullyUnfolded, moneyLeft, totalIncome, unfolded]
  );

  const handleNodeClick = useCallback(
    (nodeId: string) => {
      if (isFoldedNodeId(nodeId)) {
        setUnfolded((current) => new Set([...current, nodeId]));

        return;
      }

      const selection = selectionOfNodeId(nodeId);

      if (selection && onSelect) {
        onSelect(selection);
      }
    },
    [onSelect]
  );

  if (incomeNodes.length === 0 && groups.length === 0) {
    return (
      <p className="text-muted-foreground flex h-full items-center justify-center px-4 text-center text-xs">
        {m.budget_cash_flow_empty()}
      </p>
    );
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <SankeyChart
        aspectRatio="auto"
        className="min-h-0 flex-1"
        columns={flow.columns}
        formatValue={(value) => formatCurrency(value, currency)}
        label={m.budget_cash_flow_chart_label()}
        links={flow.links}
        onNodeClick={handleNodeClick}
      />
      {!isFullyUnfolded && unfolded.size > 0 && (
        <Button
          className="self-start"
          onClick={() => setUnfolded(NOTHING_UNFOLDED)}
          size="compact"
          variant="ghost"
        >
          {m.budget_cash_flow_fold()}
        </Button>
      )}
    </div>
  );
};
