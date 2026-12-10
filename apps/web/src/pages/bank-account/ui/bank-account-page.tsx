import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { PortfolioAccount } from "@/entities/account";
import {
  AddManualTransactionButton,
  TransactionDetailDrawer,
} from "@/features/transaction-details";
import {
  TransactionList,
  useTransactionListQuery,
} from "@/features/transaction-list";
import type { AccountChoice } from "@/features/transaction-list";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";
import { widgetQuery } from "@/widgets/dashboard";

import { useAccountTransactionsView } from "../model/use-account-transactions-view";
import { BankAccountPageView } from "./bank-account-page-view";
import { ImportCsvDialog } from "./import-csv-dialog";

const ACCOUNT_EMPTY_DESCRIPTIONS = {
  incoming: m.bank_account_transactions_empty_incoming,
  outgoing: m.bank_account_transactions_empty_outgoing,
};

const NO_ACCOUNT_CHOICE: readonly AccountChoice[] = [];

const AccountTransactions = ({
  account,
  currency,
  list,
  view,
}: {
  account: PortfolioAccount;
  currency: string;
  list: ReturnType<typeof useTransactionListQuery>;
  view: ReturnType<typeof useAccountTransactionsView>;
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { accountId, applyPatch, listInput } = view;

  const selected =
    list.transactions.find((transaction) => transaction.id === selectedId) ??
    null;

  return (
    <section
      aria-labelledby="account-transactions-title"
      className="flex flex-1 flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium" id="account-transactions-title">
          {m.nav_budget_transactions()}
        </h2>
        {account.isManual &&
        account.currency &&
        account.type !== "REAL_ESTATE" ? (
          <div className="flex items-center gap-2">
            <ImportCsvDialog accountId={account.id} />
            <AddManualTransactionButton
              accountId={account.id}
              currency={account.currency}
            />
          </div>
        ) : null}
      </div>
      <output className="sr-only">
        {list.isStale ? m.budget_view_updating() : null}
      </output>
      <TransactionList
        {...list}
        accountId={accountId}
        accounts={NO_ACCOUNT_CHOICE}
        currency={currency}
        direction={listInput.direction}
        emptyDescriptions={ACCOUNT_EMPTY_DESCRIPTIONS}
        filters={listInput.filters}
        from={listInput.from}
        grouping="day"
        onDirectionChange={(dir) => applyPatch({ dir })}
        onFiltersChange={(filters) => applyPatch({ filters })}
        onSearchChange={(q) => applyPatch({ q })}
        onSearchReplace={(next) =>
          applyPatch({ filters: next.filters, q: next.search })
        }
        onSortChange={(sort) => applyPatch({ sort })}
        onTransactionClick={(transaction) => setSelectedId(transaction.id)}
        search={listInput.search}
        sort={listInput.sort}
        to={listInput.to}
      />
      <TransactionDetailDrawer
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
          }
        }}
        open={selectedId !== null}
        transaction={selected}
      />
    </section>
  );
};

export const BankAccountPage = () => {
  const view = useAccountTransactionsView();
  const list = useTransactionListQuery(view.listInput);
  const overview = widgetQuery(
    useQuery(orpc.portfolio.getOverview.queryOptions())
  );

  const account = overview.data?.accounts.find(
    (candidate) => candidate.id === view.accountId
  );

  return (
    <BankAccountPageView
      account={account}
      overview={overview}
      transactions={
        account && overview.data ? (
          <AccountTransactions
            account={account}
            currency={overview.data.currency}
            key={account.id}
            list={list}
            view={view}
          />
        ) : null
      }
    />
  );
};
