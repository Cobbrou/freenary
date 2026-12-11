import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@freenary/ui/components/table";

import preview from "#.storybook/preview";

const holdings = [
  {
    gain: "+€412.30",
    name: "MSCI World ETF",
    quantity: "18",
    value: "€2,140.80",
  },
  { gain: "−€38.10", name: "Air Liquide", quantity: "6", value: "€1,012.20" },
  { gain: "+€96.00", name: "Livret A", quantity: "1", value: "€8,096.00" },
];

const Header = () => (
  <TableHeader>
    <TableRow>
      <TableHead>Holding</TableHead>
      <TableHead className="text-end">Quantity</TableHead>
      <TableHead className="text-end">Value</TableHead>
      <TableHead className="text-end">Gain</TableHead>
    </TableRow>
  </TableHeader>
);

const meta = preview.meta({
  component: Table,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Table",
});

export const Holdings = meta.story({
  render: () => (
    <Table>
      <Header />
      <TableBody>
        {holdings.map((holding) => (
          <TableRow key={holding.name}>
            <TableCell>{holding.name}</TableCell>
            <TableCell className="text-end tabular-nums">
              {holding.quantity}
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {holding.value}
            </TableCell>
            <TableCell className="text-end tabular-nums">
              {holding.gain}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
});

export const Empty = meta.story({
  render: () => (
    <Table>
      <Header />
      <TableBody>
        <TableEmpty
          columns={4}
          description="Connect a brokerage account to see what you hold."
          title="No holdings yet"
        />
      </TableBody>
    </Table>
  ),
});
