import { cn } from "@freenary/ui/lib/utils";

import { formatCurrency } from "@/shared/lib/format-currency";

export const TransactionAmount = ({
  amount,
  className,
  currency,
}: {
  amount: number;
  className?: string;
  currency: string;
}) => {
  const incoming = amount > 0;

  return (
    <span
      className={cn(
        "whitespace-nowrap tabular-nums",
        incoming && "text-success",
        className
      )}
    >
      {/* oxlint-disable-next-line systomic/animated-text-swap -- the sign belongs to the amount it prints; it never toggles in place */}
      {incoming ? "+" : "−"}
      {formatCurrency(Math.abs(amount), currency)}
    </span>
  );
};
