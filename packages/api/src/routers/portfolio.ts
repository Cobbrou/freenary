import { randomUUID } from "node:crypto";

import prisma, { MAX_SAFE_MINOR_UNITS } from "@freenary/db";
import { ORPCError } from "@orpc/server";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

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
import { replaceBalances } from "../lib/bank-sync";
import {
  currentAccountsOf,
  holdingsSummaryOf,
  netWorthOf,
} from "../lib/net-worth";
import {
  dateFromInstant,
  plainDateFromUtcDate,
  ratesAsOfIso,
  utcDateFromPlainDate,
} from "../lib/temporal";
import { userConverter } from "../lib/user-currency";
import { MANUAL_PROVIDER_ID, MANUAL_SESSION_ID } from "../providers/manual";
import { PROVIDER_ACCOUNT_TYPES } from "../providers/types";

const manualAccountOf = (userId: string, accountId: string) => ({
  connection: { provider: MANUAL_PROVIDER_ID, userId },
  id: accountId,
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

  deleteManualAccount: protectedProcedure
    .input(z.object({ accountId: z.string().max(64) }))
    .handler(async ({ context, input }) => {
      const { count } = await prisma.bankAccount.deleteMany({
        where: manualAccountOf(context.session.user.id, input.accountId),
      });

      if (count === 0) {
        throw notFound();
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
};
