import prisma, { MAX_SAFE_MINOR_UNITS } from "@freenary/db";
import type { Prisma, TransactionClient } from "@freenary/db";
import { ORPCError } from "@orpc/server";
import { Temporal } from "temporal-polyfill";

import { accountTypeRule } from "./account-types";
import { writeBalances } from "./bank-sync";
import { dateFromInstant } from "./temporal";

interface ManualAccount {
  currency: string;
  id: string;
}

interface ReadTransaction {
  account: ManualAccount;
  amount: number;
  id: string;
}

export const shiftedBalanceOf = (
  type: string,
  heldMinor: number,
  deltaMinor: number
): number => {
  const { isDebt } = accountTypeRule(type);
  const owedMinor = Math.abs(heldMinor) - deltaMinor;

  if (isDebt && owedMinor < 0) {
    throw new ORPCError("PRECONDITION_FAILED", {
      message: "The account would owe less than nothing",
    });
  }

  const signedOwedMinor = heldMinor < 0 ? 0 - owedMinor : owedMinor;
  const shiftedMinor = isDebt ? signedOwedMinor : heldMinor + deltaMinor;

  if (
    Math.abs(deltaMinor) > MAX_SAFE_MINOR_UNITS ||
    Math.abs(shiftedMinor) > MAX_SAFE_MINOR_UNITS
  ) {
    throw new ORPCError("UNPROCESSABLE_CONTENT", {
      message: "The balance would be too large",
    });
  }

  return shiftedMinor;
};

const writeManualBalance = async (
  db: TransactionClient,
  account: ManualAccount,
  balanceMinor: number
) => {
  const balanceAt = dateFromInstant(Temporal.Now.instant());

  await db.bankAccount.update({
    data: { balanceAt, balanceMinor },
    where: { id: account.id },
  });

  await writeBalances(db, account.id, [
    {
      balanceAt: balanceAt.toISOString(),
      balanceMinor,
      currency: account.currency,
    },
  ]);
};

const lockBalance = (db: TransactionClient, accountId: string) =>
  db.bankAccount.update({
    data: { balanceAt: dateFromInstant(Temporal.Now.instant()) },
    select: { balanceMinor: true, type: true },
    where: { id: accountId },
  });

export const storeManualBalance = (
  account: ManualAccount,
  balanceMinor: number
) => prisma.$transaction((db) => writeManualBalance(db, account, balanceMinor));

export const shiftManualBalance = async (
  db: TransactionClient,
  account: ManualAccount,
  deltaMinor: number
) => {
  if (deltaMinor === 0) {
    return;
  }

  const held = await lockBalance(db, account.id);

  await writeManualBalance(
    db,
    account,
    shiftedBalanceOf(held.type, held.balanceMinor ?? 0, deltaMinor)
  );
};

const refuseStaleRead = (count: number) => {
  if (count === 0) {
    throw new ORPCError("CONFLICT", {
      message: "The transaction changed meanwhile; load it again",
    });
  }
};

export const editManualTransaction = (
  transaction: ReadTransaction,
  fields: Prisma.TransactionUpdateManyMutationInput & { amount: number }
) =>
  prisma.$transaction(async (db) => {
    const { count } = await db.transaction.updateMany({
      data: fields,
      where: { amount: transaction.amount, id: transaction.id },
    });

    refuseStaleRead(count);
    await shiftManualBalance(
      db,
      transaction.account,
      fields.amount - transaction.amount
    );
  });

export const removeManualTransaction = (transaction: ReadTransaction) =>
  prisma.$transaction(async (db) => {
    const { count } = await db.transaction.deleteMany({
      where: { amount: transaction.amount, id: transaction.id },
    });

    refuseStaleRead(count);
    await shiftManualBalance(db, transaction.account, -transaction.amount);
  });
