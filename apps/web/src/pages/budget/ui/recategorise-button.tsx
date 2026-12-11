import { useRecategoriseTransactions } from "@/features/account-sync";

import { RecategoriseButtonView } from "./recategorise-button-view";

export const RecategoriseButton = ({ isSyncing }: { isSyncing: boolean }) => {
  const { isRecategorising, recategorise } = useRecategoriseTransactions();

  return (
    <RecategoriseButtonView
      isRecategorising={isRecategorising}
      isSyncing={isSyncing}
      onConfirm={recategorise}
    />
  );
};
