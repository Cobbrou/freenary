import prisma from "@freenary/db";
import { ORPCError, safe } from "@orpc/client";
import { Temporal } from "temporal-polyfill";

import { defaultSubscriptionDeps } from "./assistant/subscription/store";
import type { SubscriptionDeps } from "./assistant/subscription/store";
import type { Context } from "./context";
import { dateFromIsoString, utcDateFromPlainDate } from "./lib/temporal";

const SIGNED_IN_AT = dateFromIsoString("2026-01-01T00:00:00.000Z");
const FIRST_RATE_DAY = Temporal.PlainDate.from("1999-01-01");
const TEST_FOREIGN_CURRENCIES = ["GBP", "USD"];

export const guestContext = (): Context => ({
  auth: null,
  headers: new Headers(),
  session: null,
  subscriptions: defaultSubscriptionDeps,
});

export const contextOf = (
  userId: string,
  headers = new Headers(),
  subscriptions: SubscriptionDeps = defaultSubscriptionDeps
): Context => ({
  auth: null,
  headers,
  session: {
    session: {
      createdAt: SIGNED_IN_AT,
      expiresAt: SIGNED_IN_AT,
      id: `session-${userId}`,
      token: `token-${userId}`,
      updatedAt: SIGNED_IN_AT,
      userId,
    },
    user: {
      createdAt: SIGNED_IN_AT,
      email: `${userId}@example.test`,
      emailVerified: true,
      id: userId,
      name: userId,
      updatedAt: SIGNED_IN_AT,
    },
  },
  subscriptions,
});

export const codeOf = async (answer: Promise<unknown>): Promise<string> => {
  const { error } = await safe(answer);

  if (error === null) {
    return "OK";
  }

  if (error instanceof ORPCError) {
    return error.code;
  }

  throw error;
};

export const storeRatesUpToToday = async (): Promise<void> => {
  await prisma.exchangeRate.createMany({
    data: TEST_FOREIGN_CURRENCIES.flatMap((currency) =>
      [FIRST_RATE_DAY, Temporal.Now.plainDateISO("UTC")].map((day) => ({
        currency,
        date: utcDateFromPlainDate(day),
        ratePerEur: 1.1,
      }))
    ),
    skipDuplicates: true,
  });
};
