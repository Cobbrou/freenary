import type { SpendingCategoryPickerProps } from "@/entities/category";
import { SpendingCategoryPickerView } from "@/entities/category/ui/spending-category-picker-view";
import type { TransactionToCheck } from "@/features/transaction-details/model/use-transactions-to-check";

export const toCheck: TransactionToCheck[] = [
  {
    accountName: "Compte courant",
    amount: -4590,
    category: "shopping",
    counterpartyName: null,
    currency: "EUR",
    date: "2026-12-08T00:00:00.000Z",
    derivedCategory: "shopping",
    description: "CB FNAC PARIS 06",
    hasMerchant: true,
    id: "fnac",
    normalisedDescriptor: "Fnac",
    reason: "low-confidence",
  },
  {
    accountName: "Compte courant",
    amount: -50_000,
    category: "internal-transfer",
    counterpartyName: "M DUPONT",
    currency: "EUR",
    date: "2026-12-05T00:00:00.000Z",
    derivedCategory: "internal-transfer",
    description: "VIR SEPA M DUPONT",
    hasMerchant: false,
    id: "transfer",
    normalisedDescriptor: null,
    reason: "unknown-destination",
  },
];

const noop = () => null;

export const renderCategoryPicker = (picker: SpendingCategoryPickerProps) => (
  <SpendingCategoryPickerView
    {...picker}
    isSearching={false}
    onOpenChange={noop}
    onQueryChange={noop}
    suggestions={[]}
  />
);
