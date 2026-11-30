import type { Prisma, TransactionClient } from "@freenary/db";

import { INTERNAL_TRANSFER_CATEGORY } from "../lib/taxonomy";
import type { SpendingCategory } from "../lib/taxonomy";
import {
  rememberCounterpartyFor,
  releaseInferredSiblings,
} from "./internal-transfer-choice";
import {
  deleteUserOverride,
  upsertUserOverride,
  userCategoryUpdate,
} from "./user-override";

interface ChosenTransaction {
  amount: number;
  category: string | null;
  counterpartyName: string | null;
  creditorAccountIban: string | null;
  debtorAccountIban: string | null;
  isInternalTransfer: boolean;
  merchantKey: string | null;
  resolvedCategory: string | null;
}

interface CategoryChoice {
  applyToMerchant: boolean;
  category: SpendingCategory | null;
  transactionId: string;
}

export interface CategoryChoiceOutcome {
  additionalUpdated: number;
  released: number;
}

const applyToMerchantSiblings = async (
  db: TransactionClient,
  userId: string,
  tx: ChosenTransaction & { merchantKey: string },
  { category, transactionId }: CategoryChoice
): Promise<number> => {
  const siblings = {
    account: { connection: { userId } },
    categoryOverride: false,
    id: { not: transactionId },
    merchantKey: tx.merchantKey,
  };

  if (category === null) {
    await deleteUserOverride(userId, tx.merchantKey, db);

    const { count } = await db.transaction.updateMany({
      data: { category: null },
      where: siblings,
    });

    return count;
  }

  await upsertUserOverride(
    userId,
    tx.merchantKey,
    category,
    tx.counterpartyName,
    db
  );

  if (category !== INTERNAL_TRANSFER_CATEGORY) {
    await releaseInferredSiblings(db, userId, tx.merchantKey, transactionId);
  }

  const { count } = await db.transaction.updateMany({
    data: { category },
    where: siblings,
  });

  return count;
};

const categoryForThisOnly = async (
  db: TransactionClient,
  userId: string,
  tx: ChosenTransaction,
  category: SpendingCategory | null
): Promise<Prisma.TransactionUpdateInput> => {
  const chosen = userCategoryUpdate(category, tx.isInternalTransfer);

  if (category !== null || !tx.merchantKey) {
    return chosen;
  }

  const rule = await db.merchantOverride.findUnique({
    select: { category: true },
    where: { userId_merchantKey: { merchantKey: tx.merchantKey, userId } },
  });

  return rule ? { ...chosen, category: rule.category } : chosen;
};

export const applyCategoryChoice = async (
  db: TransactionClient,
  userId: string,
  tx: ChosenTransaction,
  choice: CategoryChoice
): Promise<CategoryChoiceOutcome> => {
  await db.transaction.update({
    data: choice.applyToMerchant
      ? userCategoryUpdate(choice.category, tx.isInternalTransfer)
      : await categoryForThisOnly(db, userId, tx, choice.category),
    where: { id: choice.transactionId },
  });

  if (!choice.applyToMerchant) {
    return { additionalUpdated: 0, released: 0 };
  }

  const additionalUpdated = tx.merchantKey
    ? await applyToMerchantSiblings(
        db,
        userId,
        { ...tx, merchantKey: tx.merchantKey },
        choice
      )
    : 0;

  const released = await rememberCounterpartyFor(
    db,
    userId,
    tx,
    choice.category
  );

  return { additionalUpdated, released };
};
