import { useState } from "react";

export const useCategoryScope = <TChoice>(
  apply: (choice: TChoice, applyToMerchant: boolean) => void
) => {
  const [asked, setAsked] = useState<{ choice: TChoice; open: boolean } | null>(
    null
  );

  const close = () =>
    setAsked((current) => current && { ...current, open: false });

  return {
    asked: asked?.choice,
    handleChoose: (applyToMerchant: boolean) => {
      if (asked?.open) {
        apply(asked.choice, applyToMerchant);
      }

      close();
    },
    handleDismiss: close,
    open: asked?.open === true,
    request: (choice: TChoice, hasMerchant: boolean) => {
      if (hasMerchant) {
        setAsked({ choice, open: true });

        return;
      }

      apply(choice, true);
    },
  };
};
