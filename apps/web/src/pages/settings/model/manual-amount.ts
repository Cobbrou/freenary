import { toMinor } from "@freenary/api/lib/money";

export const minorAmountOf = (input: string, currency: string): number => {
  const trimmed = input.trim().replaceAll(/\s/gu, "");

  if (trimmed === "") {
    return Number.NaN;
  }

  const major = Number(trimmed.replace(",", "."));

  return Number.isFinite(major) ? toMinor(major, currency) : Number.NaN;
};
