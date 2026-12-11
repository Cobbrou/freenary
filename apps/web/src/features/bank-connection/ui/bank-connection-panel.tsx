import { useBankConnections } from "../model/use-bank-connections";
import type {
  BankConnectionReturnTo,
  BankInstitution,
} from "../model/use-bank-connections";
import { BankConnectionPanelView } from "./bank-connection-panel-view";

interface BankConnectionPanelProps {
  banks: BankInstitution[];
  isBanksError: boolean;
  isBanksPending: boolean;
  returnTo: BankConnectionReturnTo;
  taxCountries: readonly string[];
}

export const BankConnectionPanel = ({
  banks,
  isBanksError,
  isBanksPending,
  returnTo,
  taxCountries,
}: BankConnectionPanelProps) => {
  const {
    connect,
    connecting,
    connections,
    disconnect,
    disconnectingId,
    isConnectionsMissing,
    isConnectionsPending,
    reconnect,
  } = useBankConnections({ returnTo });

  return (
    <BankConnectionPanelView
      banks={banks}
      connecting={connecting}
      connections={connections}
      disconnectingId={disconnectingId}
      isBanksError={isBanksError}
      isBanksPending={isBanksPending}
      isConnectionsMissing={isConnectionsMissing}
      isConnectionsPending={isConnectionsPending}
      onConnect={(bank) => {
        void connect(bank);
      }}
      onDisconnect={disconnect}
      onReconnect={(connection) => {
        void reconnect(connection);
      }}
      taxCountries={taxCountries}
    />
  );
};
