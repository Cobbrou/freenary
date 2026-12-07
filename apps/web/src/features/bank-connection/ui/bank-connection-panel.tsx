import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import { CircleAlertIcon } from "kubai-icons-react/line";
import { useMemo, useState } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { SearchInput } from "@/shared/ui/search-input";

import { bankSectionsOf, buildBankRows } from "../model/bank-rows";
import type { BankRow } from "../model/bank-rows";
import { useBankConnections } from "../model/use-bank-connections";
import type {
  BankConnectionReturnTo,
  BankInstitution,
} from "../model/use-bank-connections";
import { BankList } from "./bank-list";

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
  const [search, setSearch] = useState("");
  const locale = getLocale();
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

  const rows = useMemo(
    () => buildBankRows(banks, connections, locale),
    [banks, connections, locale]
  );

  const sections = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matching = query
      ? rows.filter(
          (row) =>
            row.name.toLowerCase().includes(query) ||
            row.institution?.bic?.toLowerCase().includes(query)
        )
      : rows;

    return bankSectionsOf(matching, taxCountries, locale);
  }, [locale, rows, search, taxCountries]);

  const connectRow = (row: BankRow) => {
    if (row.connection) {
      void reconnect(row.connection);

      return;
    }

    if (row.institution) {
      void connect(row.institution);
    }
  };

  if (isConnectionsMissing) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleAlertIcon />
          </EmptyMedia>
          <EmptyTitle>{m.bank_connections_error_title()}</EmptyTitle>
          <EmptyDescription>
            {m.bank_error_retry_description()}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <SearchInput
        onChange={setSearch}
        placeholder={m.bank_search_placeholder()}
        value={search}
      />
      <BankList
        connecting={connecting}
        disconnectingId={disconnectingId}
        hasSearch={search.length > 0}
        isError={isBanksError && banks.length === 0}
        isPending={isBanksPending || isConnectionsPending}
        onConnect={connectRow}
        onDisconnect={disconnect}
        sections={sections}
      />
    </div>
  );
};
