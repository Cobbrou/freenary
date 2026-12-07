import { foldForSearch } from "@/shared/lib/text";

export const SHOWN_BANKS_LIMIT = 50;

interface CatalogueEntry {
  active: boolean;
  name: string;
}

export const catalogueRowsOf = <Bank extends CatalogueEntry>(
  banks: readonly Bank[],
  query: string
): { matched: number; rows: Bank[] } => {
  const needle = foldForSearch(query.trim());
  const matching = needle
    ? banks.filter((bank) => foldForSearch(bank.name).includes(needle))
    : banks;

  const activeFirst = [
    ...matching.filter((bank) => bank.active),
    ...matching.filter((bank) => !bank.active),
  ];

  return {
    matched: matching.length,
    rows: activeFirst.slice(0, SHOWN_BANKS_LIMIT),
  };
};
