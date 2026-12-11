import { numberFormat } from "@freenary/api/lib/number-format";
import {
  DataTable,
  DataTableColumnHeader,
  DataTableFilterChips,
  DataTableFilters,
  DataTablePagination,
  DataTableSearch,
  DataTableSelectionBar,
  DataTableTitle,
  DataTableViewOptions,
  rowActionsColumn,
  selectColumn,
  useDataTable,
} from "@freenary/ui/components/data-table";
import { MenuItem } from "@freenary/ui/components/menu-item";
import type { ColumnDef } from "@tanstack/react-table";

import preview from "#.storybook/preview";

interface Payment {
  amount: number;
  category: string;
  date: string;
  id: string;
  label: string;
}

const payments: Payment[] = [
  {
    amount: -64,
    category: "Transport",
    date: "2026-03-14",
    id: "1",
    label: "SNCF Connect",
  },
  {
    amount: -23.99,
    category: "Shopping",
    date: "2026-03-13",
    id: "2",
    label: "Amazon",
  },
  {
    amount: 3200,
    category: "Salary",
    date: "2026-03-01",
    id: "3",
    label: "Acme payroll",
  },
  {
    amount: -850,
    category: "Rent",
    date: "2026-03-01",
    id: "4",
    label: "Foncia",
  },
  {
    amount: -112.4,
    category: "Groceries",
    date: "2026-03-08",
    id: "5",
    label: "Carrefour",
  },
  {
    amount: -38.5,
    category: "Restaurants",
    date: "2026-03-09",
    id: "6",
    label: "Le Comptoir",
  },
  {
    amount: -19.99,
    category: "Utilities",
    date: "2026-03-05",
    id: "7",
    label: "Free Mobile",
  },
  {
    amount: -71.3,
    category: "Groceries",
    date: "2026-03-15",
    id: "8",
    label: "Monoprix",
  },
];

const euros = numberFormat("en-GB", {
  currency: "EUR",
  style: "currency",
});

const columns: ColumnDef<Payment>[] = [
  selectColumn<Payment>(),
  {
    accessorKey: "date",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Date" />
    ),
  },
  {
    accessorKey: "label",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Label" />
    ),
  },
  {
    accessorKey: "category",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Category" />
    ),
  },
  {
    accessorKey: "amount",
    cell: ({ row }) => (
      <span className="tabular-nums">{euros.format(row.original.amount)}</span>
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
  },
  rowActionsColumn<Payment>(() => (
    <>
      <MenuItem index={0} label="Change category" />
      <MenuItem destructive index={1} label="Exclude" />
    </>
  )),
];

const PaymentsTable = ({
  loading,
  rows,
}: {
  loading?: boolean;
  rows: Payment[];
}) => {
  const table = useDataTable({
    columns,
    data: rows,
    getRowId: (payment) => payment.id,
    pageSize: 5,
  });

  return (
    <div className="flex w-192 flex-col gap-3">
      <div className="flex items-center gap-2">
        <DataTableTitle as="h2" table={table}>
          Transactions
        </DataTableTitle>
        <DataTableSearch
          column="label"
          placeholder="Search labels"
          table={table}
        />
        <DataTableFilters table={table} />
        <DataTableViewOptions table={table} />
      </div>
      <DataTableFilterChips table={table} />
      <DataTable
        empty={{ description: "Try another search.", title: "No transactions" }}
        loading={loading}
        table={table}
      />
      <DataTablePagination table={table} />
      <DataTableSelectionBar table={table} />
    </div>
  );
};

const meta = preview.meta({
  args: { rows: payments },
  component: PaymentsTable,
  parameters: { layout: "padded" },
  title: "Organisms/Data table",
});

export const Default = meta.story({});

export const Loading = meta.story({ args: { loading: true } });

export const Empty = meta.story({ args: { rows: [] } });
