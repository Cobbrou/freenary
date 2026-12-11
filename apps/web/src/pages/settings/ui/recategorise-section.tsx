import {
  useRecategoriseTransactions,
  useSyncAccounts,
} from "@/features/account-sync";

import { RecategoriseSectionView } from "./recategorise-section-view";

export const RecategoriseSection = () => {
  const { isRecategorising, recategorise } = useRecategoriseTransactions();
  const { isSyncing } = useSyncAccounts();

  return (
    <RecategoriseSectionView
      isRecategorising={isRecategorising}
      isSyncing={isSyncing}
      onRecategorise={recategorise}
    />
  );
};
