import prisma from "@freenary/db";
import type { Prisma } from "@freenary/db";
import { ORPCError } from "@orpc/server";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import { applyCategoryChoice } from "../categorisation/category-choice";
import { COUNTERPARTY_SELECT } from "../categorisation/internal-transfer-choice";
import { refreshHolderNames } from "../categorisation/own-counterparty";
import {
  cadenceWindow,
  detectRecurring,
  detectRecurringExpenses,
  stillRecurring,
  trailingCadence,
  trailingYear,
} from "../categorisation/recurrence";
import {
  startPendingCategorisation,
  startRecategorisation,
  startTransferRematch,
} from "../categorisation/run";
import { protectedProcedure } from "../index";
import { cashFlowAccountsOf, countedAccountsOf } from "../lib/account-types";
import { accountsSummary, withBalanceInstants } from "../lib/accounts-summary";
import { startAccountSync } from "../lib/bank-sync";
import {
  budgetLinesOf,
  budgetVsActualOf,
  cashFlow,
  convertedTotals,
  fixedVsVariableOf,
  merchantTotals,
  outgoingBudgetLines,
  outgoingByCategory,
  outgoingRows,
  periodInput,
  periodRows,
  sankeyOf,
  spendingBreakdownOf,
  trailingCalendarMonthKeys,
  userOutgoingByCategory,
  zeroFilledMonths,
} from "../lib/budget-aggregates";
import { incomeMonthCount } from "../lib/budget-planned";
import { countedWholeWhere } from "../lib/counted-transactions";
import { MAX_EXCLUSION_REASON_LENGTH } from "../lib/exclusion-scope";
import { consumeUserRateLimit } from "../lib/rate-limit";
import { readSyncOutcome, readSyncProgress } from "../lib/sync-progress";
import type { BudgetPipelineReason } from "../lib/sync-progress";
import { SPENDING_CATEGORIES } from "../lib/taxonomy";
import {
  dateFromInstant,
  instantFromDate,
  instantOfPlainDate,
  isoStringOfInstant,
  plainDateFromUtcDate,
  plainDateOfInstant,
} from "../lib/temporal";
import {
  effectiveCategory,
  pipelineCategory,
} from "../lib/transaction-category";
import {
  excludeAccount,
  excludeMerchant,
  excludeTransaction,
  exclusionReasonsOf,
} from "../lib/transaction-exclusion";
import { transactionFilterConditions } from "../lib/transaction-filter-conditions";
import {
  MAX_SEARCH_TEXT_LENGTH,
  transactionFiltersSchema,
} from "../lib/transaction-filters";
import { transactionPage } from "../lib/transaction-page";
import { userBudgetMonthRule } from "../lib/user-budget-month";
import { userConverter, userCurrency } from "../lib/user-currency";
import { spendingWeeksStart, weeklySpending } from "../lib/weekly-spending";
import { MANUAL_PROVIDER_ID } from "../providers/manual";
import { categorySuggestionProcedures } from "./category-suggestions";
import { savedFilterProcedures } from "./saved-filters";

const exclusionOrNotFound = <T>(
  outcome: T | null,
  message = "Transaction not found"
): T => {
  if (outcome === null) {
    throw new ORPCError("NOT_FOUND", { message });
  }

  return outcome;
};

const exclusionReasonInput = z
  .string()
  .max(MAX_EXCLUSION_REASON_LENGTH)
  .nullable()
  .optional();

const exclusionInput = z.object({
  excluded: z.boolean(),
  reason: exclusionReasonInput,
  transactionId: z.string(),
});

type StoredDate = Parameters<typeof instantFromDate>[0];

const instantPeriodOf = <P extends { from: StoredDate; to: StoredDate }>(
  period: P
) => ({
  ...period,
  from: instantFromDate(period.from),
  to: instantFromDate(period.to),
});

const periodConverter = (userId: string, from: StoredDate, to: StoredDate) =>
  userConverter(userId, plainDateFromUtcDate(from), plainDateFromUtcDate(to));

export const budgetRouter = {
  ...categorySuggestionProcedures,
  ...savedFilterProcedures,
  excludeAccount: protectedProcedure
    .input(
      z.object({
        accountId: z.string(),
        excluded: z.boolean(),
        reason: exclusionReasonInput,
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const outcome = exclusionOrNotFound(
        await excludeAccount(userId, input.accountId, {
          isExcluded: input.excluded,
          reason: input.reason,
        }),
        "Account not found"
      );

      if (outcome.changed) {
        await refreshHolderNames(userId);
        await startTransferRematch(userId);
      }

      return {
        excluded: outcome.excluded,
        exclusionReason: outcome.exclusionReason,
        rematchStarted: outcome.changed,
        updated: outcome.updated,
      };
    }),

  excludeMerchant: protectedProcedure
    .input(exclusionInput)
    .handler(async ({ context, input }) =>
      exclusionOrNotFound(
        await excludeMerchant(context.session.user.id, input.transactionId, {
          isExcluded: input.excluded,
          reason: input.reason,
        })
      )
    ),

  excludeTransaction: protectedProcedure
    .input(exclusionInput)
    .handler(async ({ context, input }) =>
      exclusionOrNotFound(
        await excludeTransaction(context.session.user.id, input.transactionId, {
          isExcluded: input.excluded,
          reason: input.reason,
        })
      )
    ),

  getAccounts: protectedProcedure.handler(async ({ context }) => {
    const userId = context.session.user.id;

    const accounts = await prisma.bankAccount.findMany({
      select: {
        connection: {
          select: { institutionName: true },
        },
        customName: true,
        iban: true,
        id: true,
        name: true,
      },
      where: {
        connection: { userId },
      },
    });

    const [transactionDateBounds, currency] = await Promise.all([
      prisma.transaction.aggregate({
        _max: { date: true },
        _min: { date: true },
        where: { account: { connection: { userId } } },
      }),
      userCurrency(userId),
    ]);

    return {
      accounts: accounts.map((a) => ({
        iban: a.iban,
        id: a.id,
        institutionName: a.connection.institutionName,
        name: a.customName ?? a.name,
      })),
      currency,
      firstTransactionDate: transactionDateBounds._min.date,
      hasAccounts: accounts.length > 0,
      lastTransactionDate: transactionDateBounds._max.date,
    };
  }),

  getBudgetVsActual: protectedProcedure
    .input(periodInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const { aggregation, from, to } = input;

      const converter = await periodConverter(userId, from, to);
      const [lines, actual] = await Promise.all([
        budgetLinesOf(userId),
        userOutgoingByCategory(
          userId,
          instantPeriodOf({ aggregation, from, to }),
          converter
        ),
      ]);

      return {
        ...budgetVsActualOf(lines, actual.byCategory, input),
        currency: converter.currency,
        unconvertedCount: actual.unconvertedCount,
      };
    }),

  getCashFlow: protectedProcedure
    .input(
      z.object({
        from: z.coerce.date(),
        grain: z.enum(["day", "week", "month"]).optional(),
        to: z.coerce.date(),
      })
    )
    .handler(({ context, input }) =>
      cashFlow(context.session.user.id, instantPeriodOf(input))
    ),

  getFixedVsVariable: protectedProcedure
    .input(periodInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const { aggregation, from, to } = input;

      const converter = await periodConverter(userId, from, to);
      const period = instantPeriodOf({ aggregation, from, to });
      const [outgoing, recurring, rule] = await Promise.all([
        outgoingRows(userId, period.from, period.to, converter),
        detectRecurringExpenses(
          userId,
          cadenceWindow(period.from, period.to),
          converter
        ),
        userBudgetMonthRule(userId),
      ]);

      return {
        ...fixedVsVariableOf(
          outgoing.rows,
          outgoingByCategory(outgoing.rows, { ...period, rule }),
          recurring
        ),
        currency: converter.currency,
        unconvertedCount: outgoing.unconvertedCount,
      };
    }),

  getMerchants: protectedProcedure
    .input(
      z.object({
        accountId: z.string().min(1).optional(),
        direction: z.enum(["incoming", "outgoing"]).optional(),
        from: z.coerce.date(),
        limit: z.number().int().min(1).max(100).default(30),
        search: z.string().max(MAX_SEARCH_TEXT_LENGTH).optional(),
        to: z.coerce.date(),
      })
    )
    .handler(({ context, input }) =>
      merchantTotals(context.session.user.id, instantPeriodOf(input))
    ),

  getPeriodOverview: protectedProcedure
    .input(periodInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const { aggregation, from, to } = input;

      const converter = await periodConverter(userId, from, to);
      const instants = instantPeriodOf({ aggregation, from, to });
      const [counted, lines, recurring, rule] = await Promise.all([
        periodRows(userId, instants.from, instants.to, converter),
        budgetLinesOf(userId),
        detectRecurringExpenses(
          userId,
          cadenceWindow(instants.from, instants.to),
          converter
        ),
        userBudgetMonthRule(userId),
      ]);

      const { currency } = converter;
      const { rows, unconvertedCount } = counted;
      const period = { ...instants, rule };
      const outgoing = rows.filter((row) => row.amount < 0);
      const byCategory = outgoingByCategory(outgoing, period);

      return {
        budgetVsActual: {
          ...budgetVsActualOf(lines, byCategory, input),
          currency,
          unconvertedCount,
        },
        fixedVsVariable: {
          ...fixedVsVariableOf(outgoing, byCategory, recurring),
          currency,
          unconvertedCount,
        },
        sankey: { ...sankeyOf(rows, period), currency, unconvertedCount },
        spendingBreakdown: {
          ...spendingBreakdownOf(byCategory),
          currency,
          unconvertedCount,
        },
      };
    }),

  getRecurring: protectedProcedure.handler(async ({ context }) => {
    const userId = context.session.user.id;
    const asOf = Temporal.Now.instant();
    const observed = trailingYear(asOf);

    const cadence = trailingCadence(asOf);
    const [storedAccounts, converter] = await Promise.all([
      prisma.bankAccount.findMany({
        select: {
          balanceAt: true,
          balanceMinor: true,
          balances: {
            select: { balanceAt: true, balanceMinor: true, currency: true },
          },
          currency: true,
          type: true,
        },
        where: countedAccountsOf(userId),
      }),
      userConverter(
        userId,
        plainDateOfInstant(cadence.from),
        plainDateOfInstant(asOf)
      ),
    ]);

    const accounts = storedAccounts.map(withBalanceInstants);
    const { availableBalanceMinor, currency, unconvertedBalanceCount } =
      accountsSummary(accounts, converter, plainDateOfInstant(asOf));

    const incomingWhere: Prisma.TransactionWhereInput = {
      AND: [countedWholeWhere],
      account: cashFlowAccountsOf(userId),
      amount: { gt: 0 },
      date: {
        gte: dateFromInstant(observed.from),
        lte: dateFromInstant(observed.to),
      },
    };

    const [detected, lines, incomingTotals, firstIncomingRow] =
      await Promise.all([
        detectRecurring(userId, cadence, converter, asOf),
        budgetLinesOf(userId),
        convertedTotals(incomingWhere, converter),
        prisma.transaction.aggregate({
          _min: { date: true },
          where: incomingWhere,
        }),
      ]);

    const outgoingLines = outgoingBudgetLines(lines);
    const plannedOutgoingMinor =
      outgoingLines.length > 0
        ? outgoingLines.reduce((sum, line) => sum + line.amount, 0)
        : null;

    const firstIncoming = firstIncomingRow._min.date;
    const monthlyIncomeMinor =
      firstIncoming === null
        ? null
        : Math.round(
            incomingTotals.incoming /
              incomeMonthCount(instantFromDate(firstIncoming), observed.to)
          );

    const live = detected.expenses.filter((expense) =>
      stillRecurring(expense, asOf)
    );

    return {
      asOf: isoStringOfInstant(asOf),
      availableBalanceMinor,
      currency,
      items: live.map((expense) => ({
        amountSpread: expense.amountSpread,
        category: expense.category,
        confidence: expense.confidence,
        currency: expense.currency,
        frequency: expense.frequency,
        intervalDays: expense.intervalDays,
        kind: expense.kind,
        lastSeen: isoStringOfInstant(expense.lastSeen),
        merchantKey: expense.merchantKey,
        merchantName: expense.merchantName,
        nextExpected: isoStringOfInstant(expense.nextExpected),
        occurrences: expense.occurrences,
        reportingAmountMinor: expense.reportingAmountMinor,
        typicalAmountMinor: expense.typicalAmountMinor,
      })),
      monthly: zeroFilledMonths(
        detected.months,
        trailingCalendarMonthKeys(asOf)
      ),
      monthlyIncomeMinor,
      plannedOutgoingMinor,
      unconvertedBalanceCount,
      unconvertedCount:
        detected.unconvertedCount + incomingTotals.unconvertedCount,
    };
  }),

  getRecurringExpenses: protectedProcedure.handler(async ({ context }) => {
    const userId = context.session.user.id;
    const asOf = Temporal.Now.instant();
    const cadence = trailingCadence(asOf);
    const detected = await detectRecurringExpenses(
      userId,
      cadence,
      await userConverter(
        userId,
        plainDateOfInstant(cadence.from),
        plainDateOfInstant(asOf)
      )
    );

    const live = detected.filter((e) => stillRecurring(e, asOf));

    return {
      expenses: live.map((e) => ({
        category: e.category,
        currency: e.currency,
        frequency: e.frequency,
        intervalDays: e.intervalDays,
        lastSeen: isoStringOfInstant(e.lastSeen),
        merchantKey: e.merchantKey,
        merchantName: e.merchantName,
        nextExpected: isoStringOfInstant(e.nextExpected),
        occurrences: e.occurrences,
        reportingAmountMinor: e.reportingAmountMinor,
        typicalAmountMinor: e.typicalAmountMinor,
      })),
    };
  }),

  getSankeyData: protectedProcedure
    .input(periodInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const converter = await periodConverter(userId, input.from, input.to);
      const period = instantPeriodOf(input);
      const [counted, rule] = await Promise.all([
        periodRows(userId, period.from, period.to, converter),
        userBudgetMonthRule(userId),
      ]);

      return {
        ...sankeyOf(counted.rows, { ...period, rule }),
        currency: converter.currency,
        unconvertedCount: counted.unconvertedCount,
      };
    }),

  getSpendingBreakdown: protectedProcedure
    .input(periodInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const converter = await periodConverter(userId, input.from, input.to);
      const outgoing = await userOutgoingByCategory(
        userId,
        instantPeriodOf(input),
        converter
      );

      return {
        ...spendingBreakdownOf(outgoing.byCategory),
        currency: converter.currency,
        unconvertedCount: outgoing.unconvertedCount,
      };
    }),

  getSpendingByWeek: protectedProcedure
    .input(
      z.object({
        to: z.coerce.date(),
        weeks: z.number().int().min(1).max(26),
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const to = plainDateFromUtcDate(input.to);
      const from = spendingWeeksStart(to, input.weeks);
      const converter = await userConverter(userId, from, to);
      const { rows, unconvertedCount } = await outgoingRows(
        userId,
        instantOfPlainDate(from),
        instantFromDate(input.to),
        converter
      );

      return {
        currency: converter.currency,
        unconvertedCount,
        weeks: weeklySpending(
          rows.map((row) => ({
            amount: row.amount,
            category: effectiveCategory(row),
            date: row.date,
          })),
          to,
          input.weeks
        ),
      };
    }),

  getSyncOutcome: protectedProcedure
    .input(z.object({ startedAt: z.coerce.date() }))
    .handler(async ({ context, input }) => {
      const outcome = await readSyncOutcome(
        context.session.user.id,
        instantFromDate(input.startedAt)
      );

      if (outcome === "running") {
        return null;
      }

      if (outcome === "lost") {
        throw new ORPCError("NOT_FOUND", {
          message: "The sync run ended without an outcome",
        });
      }

      // SAFETY: only syncAccounts writes failures, and it writes these.
      const failures = outcome.failures as BudgetPipelineReason[];

      if (failures.some((failure) => failure.kind === "sync-run")) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "The sync run failed",
        });
      }

      return {
        categorised: outcome.categorised,
        failures,
        success: failures.every(
          (failure) => failure.kind !== "connection-sync"
        ),
      };
    }),

  getSyncStatus: protectedProcedure.handler(({ context }) =>
    readSyncProgress(context.session.user.id)
  ),

  getTransactions: protectedProcedure
    .input(
      z.object({
        accountId: z.string().min(1).optional(),
        cursor: z.string().optional(),
        direction: z.enum(["incoming", "outgoing"]).optional(),
        filters: transactionFiltersSchema.optional(),
        from: z.coerce.date(),
        limit: z.number().int().min(1).max(100).default(50),
        search: z.string().max(MAX_SEARCH_TEXT_LENGTH).optional(),
        sort: z.enum(["date", "amount"]).default("date"),
        to: z.coerce.date(),
        transactionId: z.string().min(1).max(64).optional(),
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const {
        accountId,
        cursor,
        direction,
        filters,
        from,
        limit,
        search,
        sort,
        to,
        transactionId,
      } = input;

      const dateFilter = { gte: from, lte: to };
      let directionFilter: { gt: number } | { lt: number } | undefined;

      if (direction === "incoming") {
        directionFilter = { gt: 0 };
      } else if (direction === "outgoing") {
        directionFilter = { lt: 0 };
      }

      const conditions: Prisma.TransactionWhereInput[] = [];

      if (search) {
        conditions.push({
          OR: [
            {
              description: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              counterpartyName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        });
      }

      const converter = await periodConverter(userId, from, to);

      conditions.push(
        ...transactionFilterConditions(filters ?? [], converter.currency)
      );

      const baseWhere: Prisma.TransactionWhereInput = {
        account: { connection: { userId } },
        accountId,
        amount: directionFilter,
        date: dateFilter,
        id: transactionId,
      };

      if (conditions.length > 0) {
        baseWhere.AND = conditions;
      }

      const largestAmountFirst = direction === "incoming" ? "desc" : "asc";
      const [fetched, totals] = await Promise.all([
        prisma.transaction.findMany({
          cursor: cursor ? { id: cursor } : undefined,
          orderBy:
            sort === "amount"
              ? [{ amount: largestAmountFirst }, { id: "desc" }]
              : [{ date: "desc" }, { id: "desc" }],
          select: {
            account: {
              select: {
                connection: { select: { provider: true } },
                exclusionReason: true,
              },
            },
            amount: true,
            category: true,
            counterpartyName: true,
            currency: true,
            date: true,
            description: true,
            exchangeFeeMinor: true,
            exclusion: true,
            exclusionReason: true,
            id: true,
            isInternalTransfer: true,
            merchantKey: true,
            normalisedDescriptor: true,
            originalAmount: true,
            originalCurrency: true,
            resolvedCategory: true,
          },
          skip: cursor ? 1 : undefined,
          take: limit + 1,
          where: baseWhere,
        }),
        cursor ? null : convertedTotals(baseWhere, converter),
      ]);

      const { nextCursor, transactions } = transactionPage(fetched, limit);
      const exclusionReasons = await exclusionReasonsOf(userId, transactions);

      return {
        currency: converter.currency,
        nextCursor,
        totals,
        transactions: transactions.map((t) => ({
          amount: t.amount,
          category: effectiveCategory(t),
          counterpartyName: t.counterpartyName,
          currency: t.currency,
          date: t.date.toISOString(),
          derivedCategory: pipelineCategory(t),
          description: t.description,
          exchangeFeeMinor: t.exchangeFeeMinor,
          exclusion: t.exclusion,
          exclusionReason: exclusionReasons.get(t.id) ?? null,
          hasMerchant: t.merchantKey !== null && t.merchantKey.length > 0,
          id: t.id,
          isInternalTransfer: t.isInternalTransfer,
          isManual: t.account.connection.provider === MANUAL_PROVIDER_ID,
          normalisedDescriptor: t.normalisedDescriptor,
          originalAmount: t.originalAmount,
          originalCurrency: t.originalCurrency,
        })),
      };
    }),

  recategorise: protectedProcedure.handler(async ({ context }) => {
    await consumeUserRateLimit("recategorise", context.session.user.id);

    const startedAt = await startRecategorisation(context.session.user.id);

    return { startedAt: startedAt && dateFromInstant(startedAt) };
  }),

  syncAccounts: protectedProcedure
    .input(
      z
        .object({
          connectionId: z.string().optional(),
          force: z.boolean().optional(),
        })
        .optional()
    )
    .handler(async ({ context, input }) => {
      const startedAt = await startAccountSync(context.session.user.id, {
        connectionId: input?.connectionId,
        force: input?.force ?? false,
      });

      return { startedAt: startedAt && dateFromInstant(startedAt) };
    }),

  updateTransactionCategory: protectedProcedure
    .input(
      z.object({
        applyToMerchant: z.boolean().default(true),
        category: z.enum(SPENDING_CATEGORIES).nullable(),
        transactionId: z.string(),
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;

      const tx = await prisma.transaction.findFirst({
        select: {
          ...COUNTERPARTY_SELECT,
          category: true,
          id: true,
          isInternalTransfer: true,
          resolvedCategory: true,
        },
        where: {
          account: { connection: { userId } },
          id: input.transactionId,
        },
      });

      if (!tx) {
        throw new ORPCError("NOT_FOUND", {
          message: "Transaction not found",
        });
      }

      const { additionalUpdated, released } = await prisma.$transaction((db) =>
        applyCategoryChoice(db, userId, tx, input)
      );

      if (released > 0) {
        await startPendingCategorisation(userId);
      }

      const updated = await prisma.transaction.findUniqueOrThrow({
        select: {
          category: true,
          resolvedCategory: true,
        },
        where: { id: input.transactionId },
      });

      return {
        additionalUpdated,
        category: effectiveCategory(updated),
        derivedCategory: pipelineCategory(updated),
      };
    }),
};
