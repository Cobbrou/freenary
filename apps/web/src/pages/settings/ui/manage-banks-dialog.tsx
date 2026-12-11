import { useBankCatalogue } from "../model/use-bank-catalogue";
import {
  CatalogueBodyView,
  ManageBanksDialogView,
} from "./manage-banks-dialog-view";

const CatalogueBody = ({ onAddToken }: { onAddToken: () => void }) => {
  const { list, pendingIds, setActive } = useBankCatalogue();

  return (
    <CatalogueBodyView
      catalogue={list.data}
      isError={list.isError}
      isPending={list.isPending}
      onAddToken={onAddToken}
      onRetry={() => {
        void list.refetch();
      }}
      onToggle={setActive}
      pendingIds={pendingIds}
    />
  );
};

export const ManageBanksDialog = ({
  onAddToken,
}: {
  onAddToken: () => void;
}) => (
  <ManageBanksDialogView
    onAddToken={onAddToken}
    renderBody={(addToken) => <CatalogueBody onAddToken={addToken} />}
  />
);
