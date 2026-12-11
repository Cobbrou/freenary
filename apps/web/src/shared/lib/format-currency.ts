import { fromMinor, minorUnitDigits } from "@freenary/api/lib/money";
import { numberFormat } from "@freenary/api/lib/number-format";

import { getLocale } from "@/paraglide/runtime.js";

const SYMBOL_PROBE_AMOUNT = 1;

const currencyFormat = (currency: string) =>
  numberFormat(getLocale(), { currency, style: "currency" });

export const formatCurrency = (
  amountMinorUnits: number,
  currency: string
): string =>
  currencyFormat(currency).format(fromMinor(amountMinorUnits, currency));

export const formatDecimalCurrency = (
  amount: number,
  currency: string
): string => currencyFormat(currency).format(amount);

export const currencyAffix = (
  currency: string
): { align: "inline-end" | "inline-start"; symbol: string } => {
  const parts = currencyFormat(currency).formatToParts(SYMBOL_PROBE_AMOUNT);
  const symbolAt = parts.findIndex((part) => part.type === "currency");
  const numberAt = parts.findIndex((part) => part.type === "integer");

  return {
    align: symbolAt > numberAt ? "inline-end" : "inline-start",
    symbol: parts[symbolAt]?.value ?? currency,
  };
};

export const formatAmountInput = (
  amountMinorUnits: number,
  currency: string
): string => {
  const digits = minorUnitDigits(currency);

  return numberFormat(getLocale(), {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
    trailingZeroDisplay: "stripIfInteger",
    useGrouping: false,
  }).format(fromMinor(amountMinorUnits, currency));
};

export const formatCompactCurrency = (
  amountMinorUnits: number,
  currency: string
): string =>
  numberFormat(getLocale(), {
    currency,
    maximumFractionDigits: 1,
    notation: "compact",
    style: "currency",
  }).format(fromMinor(amountMinorUnits, currency));

export const formatSignedCurrency = (
  amountMinorUnits: number,
  currency: string
): string =>
  numberFormat(getLocale(), {
    currency,
    signDisplay: "exceptZero",
    style: "currency",
  }).format(fromMinor(amountMinorUnits, currency));

export interface CurrencyParts {
  minor: string;
  whole: string;
  trail: string;
}

const joinParts = (slice: Intl.NumberFormatPart[]) =>
  slice.map((part) => part.value).join("");

export const formatCurrencyParts = (
  amountMinorUnits: number,
  currency: string
): CurrencyParts => {
  const parts = currencyFormat(currency).formatToParts(
    fromMinor(amountMinorUnits, currency)
  );

  const decimalAt = parts.findIndex((part) => part.type === "decimal");
  const fractionAt = parts.findIndex((part) => part.type === "fraction");

  if (decimalAt === -1 || fractionAt === -1) {
    return { minor: "", trail: "", whole: joinParts(parts) };
  }

  return {
    minor: joinParts(parts.slice(decimalAt, fractionAt + 1)),
    trail: joinParts(parts.slice(fractionAt + 1)),
    whole: joinParts(parts.slice(0, decimalAt)),
  };
};
