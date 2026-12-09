import prisma from "@freenary/db";
import { ORPCError } from "@orpc/server";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { budgetMonthSettingInput } from "../lib/budget-month";
import { taxResidencyCountries } from "../lib/country-code";
import { dateFromInstant, utcDateFromPlainDate } from "../lib/temporal";

export const onboardingRouter = {
  completeOnboarding: protectedProcedure
    .input(
      z.object({
        budgetMonth: budgetMonthSettingInput.optional(),
        taxCountries: taxResidencyCountries.min(1),
      })
    )
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const bankConnectionCount = await prisma.bankConnection.count({
        where: { userId },
      });

      if (bankConnectionCount === 0) {
        throw new ORPCError("PRECONDITION_FAILED", {
          message: "Connect a bank before finishing onboarding",
        });
      }

      await prisma.user.update({
        data: {
          budgetMonthAnchor: input.budgetMonth?.anchor,
          budgetMonthHolidayCountry: input.budgetMonth?.country,
          budgetMonthStartDay: input.budgetMonth?.startDay,
          onboardingCompletedAt: dateFromInstant(Temporal.Now.instant()),
          taxCountries: input.taxCountries,
        },
        where: { id: userId },
      });

      return { success: true as const };
    }),

  getStatus: protectedProcedure.handler(async ({ context }) => {
    const user = await prisma.user.findUniqueOrThrow({
      select: { onboardingCompletedAt: true, taxCountries: true },
      where: { id: context.session.user.id },
    });

    return {
      completed: user.onboardingCompletedAt !== null,
      taxCountries: user.taxCountries,
    };
  }),

  setTransactionsFrom: protectedProcedure
    .input(z.object({ transactionsFrom: z.iso.date().nullable() }))
    .handler(async ({ context, input }) => {
      await prisma.user.update({
        data: {
          transactionsFrom:
            input.transactionsFrom === null
              ? null
              : utcDateFromPlainDate(
                  Temporal.PlainDate.from(input.transactionsFrom)
                ),
        },
        where: { id: context.session.user.id },
      });

      return { success: true as const };
    }),
};
