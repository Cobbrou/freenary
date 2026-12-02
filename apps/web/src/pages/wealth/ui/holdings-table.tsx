import type { AppRouter } from "@freenary/api/routers/index";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@freenary/ui/components/table";
import { cn } from "@freenary/ui/lib/utils";
import type { InferRouterOutputs } from "@orpc/server";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import {
  formatCurrency,
  formatDecimalCurrency,
} from "@/shared/lib/format-currency";

export type WealthHolding =
  InferRouterOutputs<AppRouter>["portfolio"]["listHoldings"]["holdings"][number];

const MONEY_CELL = "text-end font-mono tabular-nums";
const WIDE_COLUMN = "hidden @xl/wealth:table-cell";
const MAX_QUANTITY_DIGITS = 8;

const formatQuantity = (quantity: string) =>
  Number(quantity).toLocaleString(getLocale(), {
    maximumFractionDigits: MAX_QUANTITY_DIGITS,
  });

const gainTone = (gainMinor: number) => {
  if (gainMinor > 0) {
    return "text-success";
  }

  return gainMinor < 0 ? "text-destructive" : undefined;
};

const HoldingRow = ({ holding }: { holding: WealthHolding }) => (
  <TableRow>
    <TableCell className="max-w-64">
      <span className="block truncate font-medium">{holding.label}</span>
      {holding.code ? (
        <span className="text-muted-foreground block truncate font-mono">
          {holding.code}
        </span>
      ) : null}
    </TableCell>
    <TableCell className={cn(WIDE_COLUMN, MONEY_CELL)}>
      {formatQuantity(holding.quantity)}
    </TableCell>
    <TableCell className={cn(WIDE_COLUMN, MONEY_CELL)}>
      {holding.unitCost === null
        ? "–"
        : formatDecimalCurrency(Number(holding.unitCost), holding.currency)}
    </TableCell>
    <TableCell className={MONEY_CELL}>
      {formatCurrency(holding.valuationMinor, holding.currency)}
    </TableCell>
    <TableCell
      className={cn(
        MONEY_CELL,
        holding.unrealisedGainMinor === null
          ? undefined
          : gainTone(holding.unrealisedGainMinor)
      )}
    >
      {holding.unrealisedGainMinor === null
        ? "–"
        : formatCurrency(holding.unrealisedGainMinor, holding.currency)}
    </TableCell>
  </TableRow>
);

export const HoldingsTable = ({
  holdings,
}: {
  holdings: readonly WealthHolding[];
}) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>{m.wealth_holdings_column_holding()}</TableHead>
        <TableHead className={cn(WIDE_COLUMN, "text-end")}>
          {m.wealth_holdings_column_quantity()}
        </TableHead>
        <TableHead className={cn(WIDE_COLUMN, "text-end")}>
          {m.wealth_holdings_column_unit_cost()}
        </TableHead>
        <TableHead className="text-end">
          {m.wealth_holdings_column_value()}
        </TableHead>
        <TableHead className="text-end">
          {m.wealth_holdings_column_gain()}
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {holdings.map((holding) => (
        <HoldingRow holding={holding} key={holding.id} />
      ))}
    </TableBody>
  </Table>
);
