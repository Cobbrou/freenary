import { randomUUID } from "node:crypto";

import prisma, { MAX_SAFE_MINOR_UNITS } from "@freenary/db";
import { ORPCError } from "@orpc/server";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import { startTransferRematch } from "../categorisation/run";
import { protectedProcedure } from "../index";
import { MAX_ACCOUNT_NAME_LENGTH } from "../lib/account-name";
import {
  countedAccountsOf,
  POSITION_ACCOUNT_TYPES,
} from "../lib/account-types";
import { balancesOf, withBalanceInstants } from "../lib/accounts-summary";
import {
  balanceHistory,
  monthEndsBefore,
  unconvertedHistoryCurrencies,
} from "../lib/balance-history";
import { replaceBalances, transactionFields } from "../lib/bank-sync";
import type { TransactionInstitution } from "../lib/bank-sync";
import {
  MAX_MANUAL_CSV_LENGTH,
  MAX_MANUAL_TEXT_LENGTH,
  parseManualCsv,
} from "../lib/manual-csv";
import {
  currentAccountsOf,
  holdingsSummaryOf,
  netWorthOf,
} from "../lib/net-worth";
import { consumeUserRateLimit } from "../lib/rate-limit";
import { SPENDING_CATEGORIES } from "../lib/taxonomy";
import type { SpendingCategory } from "../lib/taxonomy";
import {
  dateFromInstant,
  plainDateFromUtcDate,
  ratesAsOfIso,
  utcDateFromPlainDate,
} from "../lib/temporal";
import { userConverter } from "../lib/user-currency";
import { MANUAL_PROVIDER_ID, MANUAL_SESSION_ID } from "../providers/manual";
import { PROVIDER_ACCOUNT_TYPES } from "../providers/types";

const manualConnectionOf = (userId: string) => ({
  provider: MANUAL_PROVIDER_ID,
  userId,
});

const manualAccountOf = (userId: string, accountId: string) => ({
  connection: manualConnectionOf(userId),
  id: accountId,
});

const manualTransactionInput = z.object({
  amountMinor: z
    .number()
    .int()
    .min(-MAX_SAFE_MINOR_UNITS)
    .max(MAX_SAFE_MINOR_UNITS)
    .refine((amount) => amount !== 0, "A transaction moves some money"),
  counterpartyName: z
    .string()
    .trim()
    .min(1)
    .max(MAX_MANUAL_TEXT_LENGTH)
    .nullish(),
  date: z.iso.date(),
  description: z.string().trim().min(1).max(MAX_MANUAL_TEXT_LENGTH),
});

type ManualTransactionInput = z.infer<typeof manualTransactionInput>;

const manualTransactionFields = (
  input: ManualTransactionInput,
  currency: string,
  providerTransactionId: string,
  institution: TransactionInstitution
) => {
  const counterparty = input.counterpartyName ?? undefined;

  return transactionFields(
    {
      amountMinor: input.amountMinor,
      bookingDate: input.date,
      creditorName: input.amountMinor < 0 ? counterparty : undefined,
      currency,
      debtorName: input.amountMinor > 0 ? counterparty : undefined,
      providerTransactionId,
      remittanceLines: [input.description],
      status: "BOOK",
    },
    institution
  );
};

const INSTITUTION_SELECT = {
  select: {
    institutionBic: true,
    institutionCountry: true,
    institutionGroup: true,
    institutionName: true,
  },
} as const;

const shiftManualBalance = async (
  accountId: string,
  currency: string,
  deltaMinor: number
) => {
  if (deltaMinor === 0) {
    return;
  }

  const balanceAt = dateFromInstant(Temporal.Now.instant());

  const { balanceMinor } = await prisma.bankAccount.update({
    data: { balanceAt, balanceMinor: { increment: deltaMinor } },
    select: { balanceMinor: true },
    where: { id: accountId },
  });

  await replaceBalances(accountId, [
    {
      balanceAt: balanceAt.toISOString(),
      balanceMinor: balanceMinor ?? deltaMinor,
      currency,
    },
  ]);
};

const findManualAccount = async (userId: string, accountId: string) => {
  const account = await prisma.bankAccount.findFirst({
    select: {
      connection: INSTITUTION_SELECT,
      currency: true,
      excluded: true,
      id: true,
    },
    where: manualAccountOf(userId, accountId),
  });

  if (!account?.currency) {
    throw new ORPCError("NOT_FOUND", { message: "Account not found" });
  }

  return { ...account, currency: account.currency };
};

type ManualAccount = Awaited<ReturnType<typeof findManualAccount>>;

const manualTransactionRow = (
  account: ManualAccount,
  row: ManualTransactionInput & {
    category?: SpendingCategory | null;
    providerTransactionId: string;
  }
) => {
  const category = row.category ?? null;

  return {
    ...manualTransactionFields(
      row,
      account.currency,
      row.providerTransactionId,
      account.connection
    ),
    accountId: account.id,
    category,
    categoryOverride: category !== null,
    exclusion: account.excluded ? ("ACCOUNT" as const) : null,
    providerTransactionId: row.providerTransactionId,
  };
};

const transactionNotFound = () =>
  new ORPCError("NOT_FOUND", { message: "Transaction not found" });

const findManualTransaction = (userId: string, transactionId: string) =>
  prisma.transaction.findFirst({
    select: {
      account: {
        select: { connection: INSTITUTION_SELECT, currency: true, id: true },
      },
      amount: true,
      categoryOverride: true,
      merchantKey: true,
      providerTransactionId: true,
    },
    where: {
      account: { connection: manualConnectionOf(userId) },
      id: transactionId,
    },
  });

const storeManualBalance = async (
  accountId: string,
  currency: string,
  balanceMinor: number
) => {
  const balanceAt = dateFromInstant(Temporal.Now.instant());

  await prisma.bankAccount.update({
    data: { balanceAt, balanceMinor },
    where: { id: accountId },
  });

  await replaceBalances(accountId, [
    { balanceAt: balanceAt.toISOString(), balanceMinor, currency },
  ]);
};

const manualBalanceSchema = z
  .number()
  .int()
  .min(-MAX_SAFE_MINOR_UNITS)
  .max(MAX_SAFE_MINOR_UNITS);

const notFound = () =>
  new ORPCError("NOT_FOUND", { message: "Account not found" });

const BALANCES_SELECT = {
  select: { balanceAt: true, balanceMinor: true, currency: true },
} as const;

export const portfolioRouter = {
  createManualAccount: protectedProcedure
    .input(
      z.object({
        balanceMinor: manualBalanceSchema,
        currency: z
          .string()
          .regex(/^[A-Z]{3}$/u, "An ISO 4217 code such as EUR"),
        name: z.string().trim().min(1).max(MAX_ACCOUNT_NAME_LENGTH),
        type: z.enum(PROVIDER_ACCOUNT_TYPES),
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const connection = await prisma.bankConnection.upsert({
        create: {
          institutionName: "Freenary",
          provider: MANUAL_PROVIDER_ID,
          providerSessionId: MANUAL_SESSION_ID,
          userId,
        },
        select: { id: true },
        update: {},
        where: {
          userId_provider_providerSessionId: {
            provider: MANUAL_PROVIDER_ID,
            providerSessionId: MANUAL_SESSION_ID,
            userId,
          },
        },
      });

      const account = await prisma.bankAccount.create({
        data: {
          connectionId: connection.id,
          currency: input.currency,
          name: input.name,
          providerAccountId: randomUUID(),
          type: input.type,
        },
        select: { id: true },
      });

      await storeManualBalance(account.id, input.currency, input.balanceMinor);

      return { accountId: account.id };
    }),

  createManualTransaction: protectedProcedure
    .input(
      manualTransactionInput.extend({
        accountId: z.string().max(64),
        category: z.enum(SPENDING_CATEGORIES).nullish(),
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const account = await findManualAccount(userId, input.accountId);

      const transaction = await prisma.transaction.create({
        data: manualTransactionRow(account, {
          ...input,
          providerTransactionId: randomUUID(),
        }),
        select: { id: true },
      });

      await shiftManualBalance(account.id, account.currency, input.amountMinor);
      await startTransferRematch(userId);

      return { transactionId: transaction.id };
    }),

  deleteManualAccount: protectedProcedure
    .input(z.object({ accountId: z.string().max(64) }))
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const { count } = await prisma.bankAccount.deleteMany({
        where: manualAccountOf(userId, input.accountId),
      });

      if (count === 0) {
        throw notFound();
      }

      await startTransferRematch(userId);

      return { ok: true };
    }),

  deleteManualTransaction: protectedProcedure
    .input(z.object({ transactionId: z.string().max(64) }))
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const transaction = await findManualTransaction(
        userId,
        input.transactionId
      );

      if (!transaction?.account.currency) {
        throw transactionNotFound();
      }

      const { count } = await prisma.transaction.deleteMany({
        where: { id: input.transactionId },
      });

      if (count > 0) {
        await shiftManualBalance(
          transaction.account.id,
          transaction.account.currency,
          -transaction.amount
        );

        await startTransferRematch(userId);
      }

      return { ok: true };
    }),

  getBalanceHistory: protectedProcedure
    .input(
      z.object({
        months: z.number().int().min(1).max(24),
        today: z.coerce.date(),
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const today = plainDateFromUtcDate(input.today);
      const [firstMonthEnd] = monthEndsBefore(today, input.months);

      const [accounts, transactions, snapshots, converter] = await Promise.all([
        prisma.bankAccount.findMany({
          select: {
            balanceMinor: true,
            balances: BALANCES_SELECT,
            currency: true,
            id: true,
            type: true,
          },
          where: countedAccountsOf(userId),
        }),
        prisma.transaction.findMany({
          select: { accountId: true, amount: true, currency: true, date: true },
          where: {
            account: countedAccountsOf(userId),
            date: {
              gte:
                firstMonthEnd &&
                utcDateFromPlainDate(firstMonthEnd.add({ days: 1 })),
            },
          },
        }),
        prisma.accountBalanceSnapshot.findMany({
          select: {
            accountId: true,
            balanceMinor: true,
            currency: true,
            day: true,
          },
          where: {
            account: {
              ...countedAccountsOf(userId),
              type: { in: POSITION_ACCOUNT_TYPES },
            },
            day: { lte: utcDateFromPlainDate(today) },
          },
        }),
        userConverter(userId, firstMonthEnd ?? today, today),
      ]);

      const heldAccounts = accounts.map(withBalanceInstants);

      return {
        currency: converter.currency,
        points: balanceHistory(
          heldAccounts,
          transactions.map((transaction) => ({
            ...transaction,
            date: plainDateFromUtcDate(transaction.date),
          })),
          snapshots.map((snapshot) => ({
            ...snapshot,
            day: plainDateFromUtcDate(snapshot.day),
          })),
          converter,
          today,
          input.months
        ),
        ratesAsOf: ratesAsOfIso(converter.ratesAsOf),
        unconvertedCurrencies: unconvertedHistoryCurrencies(
          heldAccounts,
          converter,
          today
        ),
      };
    }),

  getOverview: protectedProcedure.handler(async ({ context }) => {
    const userId = context.session.user.id;

    const now = Temporal.Now.plainDateISO("UTC");
    const [storedAccounts, holdings, converter] = await Promise.all([
      prisma.bankAccount.findMany({
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          balanceAt: true,
          balanceMinor: true,
          balances: BALANCES_SELECT,
          connection: { select: { institutionName: true, provider: true } },
          currency: true,
          customName: true,
          excluded: true,
          exclusionReason: true,
          id: true,
          name: true,
          type: true,
        },
        where: { connection: { userId } },
      }),
      prisma.holding.findMany({
        select: {
          currency: true,
          id: true,
          label: true,
          unrealisedGainMinor: true,
          valuationMinor: true,
        },
        where: { account: countedAccountsOf(userId) },
      }),
      userConverter(userId, now, now),
    ]);

    const accounts = storedAccounts.map(withBalanceInstants);
    const currentAccounts = currentAccountsOf(accounts, converter, now);
    const netWorth = netWorthOf(accounts, converter, now);

    return {
      accounts: accounts.map((account) => ({
        balanceMinor: account.balanceMinor,
        balances: balancesOf(account).map((held) => ({
          balanceMinor: held.balanceMinor,
          convertedBalanceMinor: converter.convert(
            held.balanceMinor,
            held.currency,
            now
          ),
          currency: held.currency,
        })),
        bankName: account.name,
        currency: account.currency,
        customName: account.customName,
        excluded: account.excluded,
        exclusionReason: account.exclusionReason,
        id: account.id,
        institutionName: account.connection.institutionName,
        isManual: account.connection.provider === MANUAL_PROVIDER_ID,
        name: account.customName ?? account.name,
        type: account.type,
      })),
      currency: converter.currency,
      currentAccounts: {
        ...currentAccounts,
        balancesAt:
          currentAccounts.balancesAt &&
          dateFromInstant(currentAccounts.balancesAt),
      },
      holdings: holdingsSummaryOf(holdings, converter, now),
      netWorth: {
        ...netWorth,
        balancesAt: netWorth.balancesAt && dateFromInstant(netWorth.balancesAt),
      },
      ratesAsOf: ratesAsOfIso(converter.ratesAsOf),
    };
  }),

  importManualTransactions: protectedProcedure
    .input(
      z.object({
        accountId: z.string().max(64),
        csv: z.string().max(MAX_MANUAL_CSV_LENGTH),
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      await consumeUserRateLimit("manual-csv-import", userId);

      const account = await findManualAccount(userId, input.accountId);

      const { errors, rows } = parseManualCsv(input.csv, account.currency);

      if (errors.length > 0) {
        throw new ORPCError("BAD_REQUEST", {
          data: { errors },
          message: "The file has lines Freenary cannot read",
        });
      }

      const created = await prisma.transaction.createManyAndReturn({
        data: rows.map((row) => manualTransactionRow(account, row)),
        select: { amount: true },
        skipDuplicates: true,
      });

      if (created.length > 0) {
        await shiftManualBalance(
          account.id,
          account.currency,
          created.reduce((sum, row) => sum + row.amount, 0)
        );

        await startTransferRematch(userId);
      }

      return {
        imported: created.length,
        skipped: rows.length - created.length,
      };
    }),

  listHoldings: protectedProcedure.handler(async ({ context }) => {
    const userId = context.session.user.id;
    const now = Temporal.Now.plainDateISO("UTC");
    const [holdings, converter] = await Promise.all([
      prisma.holding.findMany({
        orderBy: [{ valuationMinor: "desc" }, { id: "asc" }],
        select: {
          accountId: true,
          code: true,
          currency: true,
          id: true,
          label: true,
          quantity: true,
          unitCost: true,
          unrealisedGainMinor: true,
          valuationMinor: true,
          valuedAt: true,
        },
        where: { account: countedAccountsOf(userId) },
      }),
      userConverter(userId, now, now),
    ]);

    return {
      currency: converter.currency,
      holdings: holdings.map((holding) => ({
        ...holding,
        convertedValuationMinor: converter.convert(
          holding.valuationMinor,
          holding.currency,
          now
        ),
        quantity: holding.quantity.toString(),
        unitCost: holding.unitCost?.toString() ?? null,
      })),
      ratesAsOf: ratesAsOfIso(converter.ratesAsOf),
    };
  }),

  renameAccount: protectedProcedure
    .input(
      z.object({
        accountId: z.string().max(64),
        name: z.string().trim().max(MAX_ACCOUNT_NAME_LENGTH).nullable(),
      })
    )
    .handler(async ({ context, input }) => {
      const { count } = await prisma.bankAccount.updateMany({
        data: { customName: input.name || null },
        where: {
          connection: { userId: context.session.user.id },
          id: input.accountId,
        },
      });

      if (count === 0) {
        throw notFound();
      }

      return { ok: true };
    }),

  setManualBalance: protectedProcedure
    .input(
      z.object({
        accountId: z.string().max(64),
        balanceMinor: manualBalanceSchema,
      })
    )
    .handler(async ({ context, input }) => {
      const account = await prisma.bankAccount.findFirst({
        select: { currency: true, id: true },
        where: manualAccountOf(context.session.user.id, input.accountId),
      });

      if (!account?.currency) {
        throw notFound();
      }

      await storeManualBalance(
        account.id,
        account.currency,
        input.balanceMinor
      );

      return { ok: true };
    }),

  updateManualTransaction: protectedProcedure
    .input(manualTransactionInput.extend({ transactionId: z.string().max(64) }))
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const transaction = await findManualTransaction(
        userId,
        input.transactionId
      );

      if (
        !(transaction?.account.currency && transaction.providerTransactionId)
      ) {
        throw transactionNotFound();
      }

      const fields = manualTransactionFields(
        input,
        transaction.account.currency,
        transaction.providerTransactionId,
        transaction.account.connection
      );

      const resolution =
        transaction.categoryOverride ||
        fields.merchantKey === transaction.merchantKey
          ? {}
          : {
              resolutionConfidence: null,
              resolutionStage: null,
              resolvedCategory: null,
            };

      const { count } = await prisma.transaction.updateMany({
        data: { ...fields, ...resolution },
        where: { amount: transaction.amount, id: input.transactionId },
      });

      if (count === 0) {
        throw new ORPCError("CONFLICT", {
          message: "The transaction changed meanwhile; load it again",
        });
      }

      await shiftManualBalance(
        transaction.account.id,
        transaction.account.currency,
        input.amountMinor - transaction.amount
      );

      await startTransferRematch(userId);

      return { ok: true };
    }),
};
