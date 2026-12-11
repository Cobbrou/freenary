import { Button } from "@freenary/ui/components/button";
import { useIcon } from "@freenary/ui/lib/icon-context";
import type { ReactNode } from "react";

import {
  BankLinkingCheckFailed,
  BankLinkingUnavailable,
} from "@/features/bank-connection";
import type { BankLinking } from "@/features/bank-connection";
import { m } from "@/paraglide/messages.js";
import { WizardStepHeader } from "@/shared/ui/wizard";

interface BankConnectionStepViewProps {
  bankLinking: BankLinking;
  connectedCount: number;
  onBack: () => void;
  onContinue: () => void;
  panel: ReactNode;
}

export const BankConnectionStepView = ({
  bankLinking,
  connectedCount,
  onBack,
  onContinue,
  panel,
}: BankConnectionStepViewProps) => {
  const ArrowLeftIcon = useIcon("arrow-left");
  const hasConnectedBank = connectedCount > 0;
  const isPrimary = hasConnectedBank || bankLinking !== "available";

  const renderBankLinking = () => {
    if (bankLinking === "check-failed") {
      return <BankLinkingCheckFailed />;
    }

    if (bankLinking === "unavailable") {
      return (
        <BankLinkingUnavailable>
          <p className="text-muted-foreground text-sm">
            {m.onboarding_bank_unavailable_ask_operator()}
          </p>
        </BankLinkingUnavailable>
      );
    }

    return panel;
  };

  return (
    <div className="flex flex-col gap-6">
      <WizardStepHeader
        description={m.onboarding_bank_description()}
        title={m.onboarding_bank_title()}
      />
      {renderBankLinking()}
      <div className="flex items-center justify-between gap-3">
        <Button
          leadingIcon={ArrowLeftIcon}
          onClick={onBack}
          type="button"
          variant="ghost"
        >
          {m.onboarding_back()}
        </Button>
        <Button
          onClick={onContinue}
          type="button"
          variant={isPrimary ? "primary" : "tertiary"}
        >
          {hasConnectedBank
            ? m.onboarding_continue_with_count({ count: connectedCount })
            : m.onboarding_bank_skip()}
        </Button>
      </div>
    </div>
  );
};
