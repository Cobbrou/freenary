import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@freenary/ui/components/item";
import { ScrollArea } from "@freenary/ui/components/scroll-area";
import { Switch } from "@freenary/ui/components/switch";
import {
  CircleAlertIcon,
  KeyRoundIcon,
  LandmarkIcon,
} from "kubai-icons-react/line";
import { useState } from "react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { countryName } from "@/shared/lib/countries";
import { SearchInput } from "@/shared/ui/search-input";

import {
  catalogueRowsOf,
  SHOWN_BANKS_LIMIT,
} from "../model/bank-catalogue-rows";
import type { CatalogueBank, CatalogueList } from "../model/use-bank-catalogue";

interface CatalogueBodyViewProps {
  catalogue: CatalogueList | undefined;
  isError: boolean;
  isPending: boolean;
  onAddToken: () => void;
  onRetry: () => void;
  onToggle: (bank: CatalogueBank, active: boolean) => void;
  pendingIds: ReadonlySet<string | undefined>;
}

interface ManageBanksDialogViewProps {
  onAddToken: () => void;
  renderBody: (onAddToken: () => void) => ReactNode;
}

const BankRow = ({
  bank,
  isPending,
  onToggle,
}: {
  bank: CatalogueBank;
  isPending: boolean;
  onToggle: () => void;
}) => (
  <li>
    <Item size="sm">
      <ItemContent className="min-w-0">
        <ItemTitle className="block w-full break-words">{bank.name}</ItemTitle>
        {bank.country ? (
          <ItemDescription>
            {countryName(bank.country, getLocale())}
          </ItemDescription>
        ) : null}
      </ItemContent>
      <ItemActions>
        <Switch
          checked={bank.active}
          className="p-0 [&>span:last-child]:sr-only"
          disabled={isPending}
          label={m.bank_catalogue_switch_label({ bank: bank.name })}
          onToggle={onToggle}
        />
      </ItemActions>
    </Item>
  </li>
);

export const CatalogueBodyView = ({
  catalogue,
  isError,
  isPending,
  onAddToken,
  onRetry,
  onToggle,
  pendingIds,
}: CatalogueBodyViewProps) => {
  const [search, setSearch] = useState("");

  if (isPending) {
    return (
      <p aria-busy="true" className="text-muted-foreground px-3 py-6 text-sm">
        {m.bank_catalogue_loading()}
      </p>
    );
  }

  if (isError || catalogue === undefined) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleAlertIcon />
          </EmptyMedia>
          <EmptyTitle>{m.bank_catalogue_error_title()}</EmptyTitle>
          <EmptyDescription>
            {m.bank_catalogue_error_description()}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onRetry} variant="secondary">
            {m.settings_retry()}
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (catalogue.status === "unsupported") {
    return (
      <p className="text-muted-foreground px-3 py-6 text-sm">
        {m.bank_catalogue_unsupported()}
      </p>
    );
  }

  if (catalogue.status === "needs-token") {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <KeyRoundIcon />
          </EmptyMedia>
          <EmptyTitle>{m.bank_catalogue_needs_token_title()}</EmptyTitle>
          <EmptyDescription>
            {m.bank_catalogue_needs_token_description()}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onAddToken} variant="secondary">
            {m.bank_catalogue_add_token()}
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const { banks } = catalogue;
  const activated = banks.filter((bank) => bank.active).length;
  const { matched, rows } = catalogueRowsOf(banks, search);

  return (
    <div className="flex flex-col gap-2.5">
      <SearchInput
        onChange={setSearch}
        placeholder={m.bank_search_placeholder()}
        value={search}
      />
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {m.bank_catalogue_count({ activated, total: banks.length })}
      </p>
      {rows.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LandmarkIcon />
            </EmptyMedia>
            <EmptyTitle>{m.bank_list_empty_search_title()}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <ScrollArea viewportClassName="max-h-80 scroll-fade">
          <ul className="flex flex-col">
            {rows.map((bank) => (
              <BankRow
                bank={bank}
                isPending={pendingIds.has(bank.id)}
                key={bank.id}
                onToggle={() => onToggle(bank, !bank.active)}
              />
            ))}
          </ul>
        </ScrollArea>
      )}
      {matched > SHOWN_BANKS_LIMIT ? (
        <p className="text-muted-foreground text-sm">
          {m.bank_catalogue_more({ matched, shown: SHOWN_BANKS_LIMIT })}
        </p>
      ) : null}
    </div>
  );
};

export const ManageBanksDialogView = ({
  onAddToken,
  renderBody,
}: ManageBanksDialogViewProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger render={<Button variant="secondary" />}>
        {m.bank_catalogue_open()}
      </DialogTrigger>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{m.bank_catalogue_title()}</DialogTitle>
          <DialogDescription>
            {m.bank_catalogue_description()}
          </DialogDescription>
        </DialogHeader>
        {open
          ? renderBody(() => {
              setOpen(false);
              onAddToken();
            })
          : null}
      </DialogContent>
    </Dialog>
  );
};
