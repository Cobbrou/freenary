import { Button } from "@freenary/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@freenary/ui/components/item";
import { useRegisterFluidHoverItem } from "@freenary/ui/hooks/use-fluid-hover";
import { LandmarkIcon } from "kubai-icons-react/line";
import { useRef } from "react";

import { m } from "@/paraglide/messages.js";

import type { BankPickerItem } from "../model/bank-rows";
import { DisconnectBankDialog } from "./disconnect-bank-dialog";

interface BankCardProps {
  connecting: boolean;
  disconnecting: boolean;
  hoverIndex: number;
  item: BankPickerItem;
  onConnect: () => void;
  onDisconnect: () => void;
  registerHoverItem: (index: number, element: HTMLElement | null) => void;
}

export const BankCard = ({
  connecting,
  disconnecting,
  hoverIndex,
  item: { description, row },
  onConnect,
  onDisconnect,
  registerHoverItem,
}: BankCardProps) => {
  const rowRef = useRef<HTMLLIElement>(null);
  useRegisterFluidHoverItem(registerHoverItem, hoverIndex, rowRef);

  const isConnected = row.connection?.status === "ACTIVE";

  return (
    <Item
      render={<li ref={rowRef} />}
      className={row.connection ? "border-primary bg-secondary" : undefined}
      size="sm"
      variant="outline"
    >
      <ItemMedia
        className="text-muted-foreground [&_img]:object-contain [&_svg]:size-5"
        variant="image"
      >
        {row.logo ? <img alt="" src={row.logo} /> : <LandmarkIcon />}
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="block w-full break-words">{row.name}</ItemTitle>
        {description ? (
          <ItemDescription className="line-clamp-none">
            {description}
          </ItemDescription>
        ) : null}
      </ItemContent>
      <ItemActions>
        {isConnected ? null : (
          <Button
            aria-label={m.bank_connect_aria_label({ institution: row.name })}
            loading={connecting}
            onClick={onConnect}
            type="button"
            variant="secondary"
          >
            {m.bank_connect()}
          </Button>
        )}
        {row.connection && isConnected ? (
          <DisconnectBankDialog
            accountCount={row.connection.accounts.length}
            institutionName={row.name}
            isDisconnecting={disconnecting}
            onConfirm={onDisconnect}
          />
        ) : null}
      </ItemActions>
    </Item>
  );
};
