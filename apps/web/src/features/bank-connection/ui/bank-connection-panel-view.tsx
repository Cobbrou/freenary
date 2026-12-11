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
import type {
  BankConnection,
  BankInstitution,
} from "../model/use-bank-connections";
import { BankList } from "./bank-list";

interface BankConnectionPanelViewProps {
  banks: BankInstitution[];
  connecting: string | null;
  connections: BankConnection[];
  disconnectingId: string | null;
  isBanksError: boolean;
  isBanksPending: boolean;
  isConnectionsMissing: boolean;
  isConnectionsPending: boolean;
  onConnect: (bank: BankInstitution) => void;
  onDisconnect: (connectionId: string) => void;
  onReconnect: (connection: BankConnection) => void;
  taxCountries: readonly string[];
}

export const BankConnectionPanelView = ({
  banks,
  connecting,
  connections,
  disconnectingId,
  isBanksError,
  isBanksPending,
  isConnectionsMissing,
  isConnectionsPending,
  onConnect,
  onDisconnect,
  onReconnect,
  taxCountries,
}: BankConnectionPanelViewProps) => {
  const [search, setSearch] = useState("");
  const locale = getLocale();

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
      onReconnect(row.connection);

      return;
    }

    if (row.institution) {
      onConnect(row.institution);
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
        onDisconnect={onDisconnect}
        sections={sections}
      />
    </div>
  );
};
