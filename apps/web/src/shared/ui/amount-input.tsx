import { toMinor } from "@freenary/api/lib/money";
import { Input } from "@freenary/ui/components/input";
import type { InputProps } from "@freenary/ui/components/input";
import { cn } from "@freenary/ui/lib/utils";

import { currencyAffix } from "@/shared/lib/format-currency";

interface AmountInputProps extends Omit<InputProps, "inputMode" | "type"> {
  currency: string;
}

export const AmountInput = ({
  className,
  currency,
  ...props
}: AmountInputProps) => {
  const { align, symbol } = currencyAffix(currency);
  const affix = (
    <span aria-hidden className="text-muted-foreground shrink-0 text-sm">
      {symbol}
    </span>
  );

  return (
    <div className={cn("flex min-w-0 items-center gap-1.5", className)}>
      {align === "inline-start" && affix}
      <Input inputMode="decimal" {...props} />
      {align === "inline-end" && affix}
    </div>
  );
};

export const minorAmountOf = (input: string, currency: string): number => {
  const trimmed = input.trim().replaceAll(/\s/gu, "");

  if (trimmed === "") {
    return Number.NaN;
  }

  const major = Number(trimmed.replace(",", "."));

  return Number.isFinite(major) ? toMinor(major, currency) : Number.NaN;
};
