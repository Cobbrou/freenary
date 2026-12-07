import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import { FluidHoverHighlight } from "@freenary/ui/components/fluid-hover-highlight";
import { ScrollArea } from "@freenary/ui/components/scroll-area";
import { useFluidHover } from "@freenary/ui/hooks/use-fluid-hover";
import { CircleAlertIcon, LandmarkIcon } from "kubai-icons-react/line";
import { useRef } from "react";

import { m } from "@/paraglide/messages.js";

import type { BankRow, BankSection, BankSectionKind } from "../model/bank-rows";
import { BankCard } from "./bank-card";
import { BankListSkeleton } from "./bank-list-skeleton";

interface BankListProps {
  connecting: string | null;
  disconnectingId: string | null;
  hasSearch: boolean;
  isError: boolean;
  isPending: boolean;
  onConnect: (row: BankRow) => void;
  onDisconnect: (connectionId: string) => void;
  sections: BankSection[];
}

const LIST_VIEWPORT_CLASS = "max-h-80 scroll-fade";

const SECTION_TITLES = {
  all: m.bank_section_all,
  connected: m.bank_section_connected,
  other: m.bank_section_other,
  residency: m.bank_section_residency,
} satisfies Record<BankSectionKind, () => string>;

export const BankList = ({
  connecting,
  disconnectingId,
  hasSearch,
  isError,
  isPending,
  onConnect,
  onDisconnect,
  sections,
}: BankListProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  const hover = useFluidHover(listRef, {
    axis: "y",
    gapClick: false,
    nearest: true,
  });

  if (isPending) {
    return (
      <ScrollArea aria-busy="true" viewportClassName={LIST_VIEWPORT_CLASS}>
        <output className="sr-only">{m.bank_list_loading()}</output>
        <div aria-hidden="true">
          <BankListSkeleton rows={4} />
        </div>
      </ScrollArea>
    );
  }

  if (isError) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleAlertIcon />
          </EmptyMedia>
          <EmptyTitle>{m.bank_list_error_title()}</EmptyTitle>
          <EmptyDescription>
            {m.bank_error_retry_description()}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (sections.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LandmarkIcon />
          </EmptyMedia>
          <EmptyTitle>
            {hasSearch
              ? m.bank_list_empty_search_title()
              : m.bank_list_empty_title()}
          </EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }

  const sectionStarts = sections.map((_, sectionIndex) =>
    sections
      .slice(0, sectionIndex)
      .reduce((count, section) => count + section.items.length, 0)
  );

  return (
    <ScrollArea viewportClassName={LIST_VIEWPORT_CLASS}>
      <div
        className="relative flex flex-col gap-4"
        ref={listRef}
        {...hover.handlers}
      >
        <FluidHoverHighlight className="rounded-md" hover={hover} />
        {sections.map((section, sectionIndex) => {
          const titleId = `bank-section-${section.kind}`;
          const isTitled = section.kind !== "all" || sections.length > 1;

          return (
            <section
              aria-labelledby={isTitled ? titleId : undefined}
              className="flex flex-col gap-2"
              key={section.kind}
            >
              {isTitled ? (
                <h3
                  className="text-muted-foreground text-xs font-medium"
                  id={titleId}
                >
                  {SECTION_TITLES[section.kind]()}
                </h3>
              ) : null}
              <ul className="flex flex-col gap-2.5">
                {section.items.map((item, itemIndex) => {
                  const { row } = item;
                  const index = (sectionStarts[sectionIndex] ?? 0) + itemIndex;

                  return (
                    <BankCard
                      key={row.id}
                      connecting={
                        connecting === row.id ||
                        (row.connection !== null &&
                          connecting === row.connection.id)
                      }
                      disconnecting={disconnectingId === row.connection?.id}
                      hoverIndex={index}
                      item={item}
                      onConnect={() => onConnect(row)}
                      onDisconnect={() => {
                        if (row.connection) {
                          onDisconnect(row.connection.id);
                        }
                      }}
                      registerHoverItem={hover.registerItem}
                    />
                  );
                })}
              </ul>
              {section.total > section.items.length ? (
                <p className="text-muted-foreground text-xs">
                  {m.bank_section_more({
                    matched: section.total,
                    shown: section.items.length,
                  })}
                </p>
              ) : null}
            </section>
          );
        })}
      </div>
    </ScrollArea>
  );
};
