import prisma from "@freenary/db";
import type { TransactionClient } from "@freenary/db";
import { ORPCError } from "@orpc/server";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { cashFlowAccountsOf, SAVING_CATEGORIES } from "../lib/account-types";
import { withBalanceInstants } from "../lib/accounts-summary";
import {
  accountsSavedMinor,
  contributedMinor,
  GOAL_ACCOUNT_TYPES,
  goalProgressOf,
  MAX_SAVINGS_GOAL_ACCOUNTS,
  MAX_SAVINGS_GOAL_NAME_LENGTH,
  MAX_SAVINGS_GOALS,
} from "../lib/savings-goals";
import { plainDateFromUtcDate, utcDateFromPlainDate } from "../lib/temporal";
import { effectiveCategory } from "../lib/transaction-category";
import { categoryIsOneOf } from "../lib/transaction-filter-conditions";
import { userConverter } from "../lib/user-currency";

const goalFields = z.object({
  accountIds: z.array(z.string().max(64)).max(MAX_SAVINGS_GOAL_ACCOUNTS),
  category: z.enum(SAVING_CATEGORIES).nullable(),
  name: z.string().trim().min(1).max(MAX_SAVINGS_GOAL_NAME_LENGTH),
  targetDate: z.iso.date().nullable(),
  targetMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

type GoalFields = z.infer<typeof goalFields>;

const followsOneThing = ({ accountIds, category }: GoalFields) =>
  accountIds.length > 0 !== (category !== null);

const FOLLOWS_ONE_THING = {
  message: "A goal follows accounts or a saving category, not both",
  path: ["accountIds"],
};

const ownAccountIds = async (
  db: TransactionClient,
  userId: string,
  accountIds: readonly string[]
) => {
  const unique = [...new Set(accountIds)];
  const owned = await db.bankAccount.count({
    where: {
      connection: { userId },
      id: { in: unique },
      type: { in: GOAL_ACCOUNT_TYPES },
    },
  });

  if (owned !== unique.length) {
    throw new ORPCError("NOT_FOUND", { message: "Account not found" });
  }

  return unique;
};

const goalData = (input: GoalFields) => ({
  category: input.category,
  name: input.name,
  targetDate:
    input.targetDate === null
      ? null
      : utcDateFromPlainDate(Temporal.PlainDate.from(input.targetDate)),
  targetMinor: input.targetMinor,
});

export const savingsGoalsRouter = {
  create: protectedProcedure
    .input(goalFields.refine(followsOneThing, FOLLOWS_ONE_THING))
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;

      return await prisma.$transaction(async (tx) => {
        const kept = await tx.savingsGoal.count({ where: { userId } });

        if (kept >= MAX_SAVINGS_GOALS) {
          throw new ORPCError("BAD_REQUEST", {
            message: `Keep at most ${MAX_SAVINGS_GOALS} savings goals`,
          });
        }

        const accountIds = await ownAccountIds(tx, userId, input.accountIds);
        const created = await tx.savingsGoal.create({
          data: {
            ...goalData(input),
            accounts: {
              create: accountIds.map((accountId) => ({ accountId })),
            },
            userId,
          },
          select: { id: true },
        });

        return { id: created.id };
      });
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().max(64) }))
    .handler(async ({ context, input }) => {
      const { count } = await prisma.savingsGoal.deleteMany({
        where: { id: input.id, userId: context.session.user.id },
      });

      if (count === 0) {
        throw new ORPCError("NOT_FOUND", { message: "Savings goal not found" });
      }

      return { id: input.id };
    }),

  list: protectedProcedure
    .input(z.object({ today: z.coerce.date() }))
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const goals = await prisma.savingsGoal.findMany({
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          accounts: {
            select: {
              account: {
                select: {
                  balanceMinor: true,
                  balances: {
                    select: {
                      balanceAt: true,
                      balanceMinor: true,
                      currency: true,
                    },
                  },
                  currency: true,
                  customName: true,
                  id: true,
                  name: true,
                  type: true,
                },
              },
            },
          },
          category: true,
          createdAt: true,
          id: true,
          name: true,
          targetDate: true,
          targetMinor: true,
        },
        where: { userId },
      });

      const today = plainDateFromUtcDate(input.today);
      let since = today;

      for (const goal of goals) {
        const goalDay = plainDateFromUtcDate(goal.createdAt);

        if (
          goal.category !== null &&
          Temporal.PlainDate.compare(goalDay, since) < 0
        ) {
          since = goalDay;
        }
      }

      const followsCategory = goals.some((goal) => goal.category !== null);
      const [converter, contributions] = await Promise.all([
        userConverter(userId, since, today),
        followsCategory
          ? prisma.transaction.findMany({
              select: {
                amount: true,
                category: true,
                currency: true,
                date: true,
                originalAmount: true,
                originalCurrency: true,
                resolvedCategory: true,
              },
              where: {
                AND: [
                  {
                    account: { ...cashFlowAccountsOf(userId), excluded: false },
                    date: { gte: utcDateFromPlainDate(since) },
                    exclusion: null,
                  },
                  categoryIsOneOf(SAVING_CATEGORIES),
                ],
              },
            })
          : [],
      ]);

      const contributionDays = contributions.map((row) => ({
        ...row,
        date: plainDateFromUtcDate(row.date),
      }));

      return {
        currency: converter.currency,
        goals: goals.map((goal) => {
          const accounts = goal.accounts.map(({ account }) => account);
          const goalStart = plainDateFromUtcDate(goal.createdAt);
          const savedMinor =
            goal.category === null
              ? accountsSavedMinor(
                  accounts.map(withBalanceInstants),
                  converter,
                  today
                )
              : contributedMinor(
                  contributionDays.filter(
                    (row) =>
                      Temporal.PlainDate.compare(row.date, goalStart) >= 0 &&
                      effectiveCategory(row) === goal.category
                  ),
                  converter
                );

          return {
            ...goalProgressOf({
              savedMinor,
              targetDate:
                goal.targetDate && plainDateFromUtcDate(goal.targetDate),
              targetMinor: goal.targetMinor,
              today,
            }),
            accounts: accounts.map((account) => ({
              id: account.id,
              name: account.customName ?? account.name,
              type: account.type,
            })),
            category:
              SAVING_CATEGORIES.find((slug) => slug === goal.category) ?? null,
            followsNothing: goal.category === null && accounts.length === 0,
            id: goal.id,
            name: goal.name,
            startedOn: plainDateFromUtcDate(goal.createdAt).toString(),
            targetDate: goal.targetDate
              ? plainDateFromUtcDate(goal.targetDate).toString()
              : null,
            targetMinor: goal.targetMinor,
          };
        }),
      };
    }),

  update: protectedProcedure
    .input(
      goalFields
        .extend({ id: z.string().max(64) })
        .refine(followsOneThing, FOLLOWS_ONE_THING)
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;

      await prisma.$transaction(async (tx) => {
        const { count } = await tx.savingsGoal.updateMany({
          data: goalData(input),
          where: { id: input.id, userId },
        });

        if (count === 0) {
          throw new ORPCError("NOT_FOUND", {
            message: "Savings goal not found",
          });
        }

        const accountIds = await ownAccountIds(tx, userId, input.accountIds);

        await tx.savingsGoalAccount.deleteMany({ where: { goalId: input.id } });
        await tx.savingsGoalAccount.createMany({
          data: accountIds.map((accountId) => ({
            accountId,
            goalId: input.id,
          })),
        });
      });

      return { id: input.id };
    }),
};
