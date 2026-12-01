import { toMinor } from "../../lib/money";
import type { ProviderHolding } from "../types";
import type { PowensInvestment } from "./client";
import { isReported } from "./client";

const vouchedCodeType = (
  codeType: string | null | undefined
): ProviderHolding["codeType"] =>
  codeType === "AMF" || codeType === "ISIN" ? codeType : undefined;

export const mapPowensInvestment = (
  investment: PowensInvestment,
  currency: string
): ProviderHolding | null => {
  const {
    code_type: codeType,
    diff,
    quantity,
    unitprice,
    unitvalue,
    valuation,
  } = investment;

  if (investment.deleted || !(isReported(quantity) && isReported(valuation))) {
    return null;
  }

  return {
    code: investment.code ?? undefined,
    codeType: vouchedCodeType(codeType),
    currency,
    label: investment.label ?? "",
    providerHoldingId: String(investment.id),
    quantity: String(quantity),
    unitCost: isReported(unitprice) ? String(unitprice) : undefined,
    unitValue: isReported(unitvalue) ? String(unitvalue) : undefined,
    unrealisedGainMinor: isReported(diff) ? toMinor(diff, currency) : undefined,
    valuationMinor: toMinor(valuation, currency),
    valuedAt: investment.vdate ?? undefined,
  };
};

export const mapPowensInvestments = (
  investments: readonly PowensInvestment[],
  currency: string
): ProviderHolding[] => {
  const holdings: ProviderHolding[] = [];

  for (const investment of investments) {
    const holding = mapPowensInvestment(investment, currency);

    if (holding) {
      holdings.push(holding);
    }
  }

  return holdings;
};
