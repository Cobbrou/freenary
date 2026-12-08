import { beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import type { RouterClient } from "@orpc/server";
import { createRouterClient } from "@orpc/server";
import { Temporal } from "temporal-polyfill";

import {
  dateFromIsoString,
  plainDateFromUtcDate,
  utcDateFromPlainDate,
} from "../lib/temporal";
import { notifyTransactionsToCheck } from "../notifications/transactions-to-check";
import { mockSessionCode } from "../providers/mock/session";
import { contextOf } from "../testing";
import { appRouter } from "./index";

type Client = RouterClient<typeof appRouter>;

const BOOKED_ON = dateFromIsoString("2026-10-01T00:00:00.000Z");

const clientOf = (userId: string): Client =>
  createRouterClient(appRouter, { context: contextOf(userId) });

const createMember = async (name: string) => {
  const id = `${name}-${randomUUID()}`;

  await prisma.user.create({
    data: { email: `${id}@example.test`, firstName: name, id },
  });

  const { accounts } = await prisma.bankConnection.create({
    data: {
      accounts: {
        create: {
          currency: "EUR",
          name: "Checking",
          providerAccountId: "checking",
        },
      },
      institutionCountry: "FR",
      institutionId: "mock-bank",
      institutionName: "Mock Bank",
      provider: "mock",
      providerSessionId: mockSessionCode(plainDateFromUtcDate(BOOKED_ON)),
      userId: id,
    },
    select: { accounts: { select: { id: true } } },
  });

  return { accountId: accounts[0]?.id ?? "", id };
};

const createToCheck = async (accountId: string, day: number) => {
  const { id } = await prisma.transaction.create({
    data: {
      accountId,
      amount: -1250,
      currency: "EUR",
      date: utcDateFromPlainDate(new Temporal.PlainDate(2026, 10, day)),
      description: `SHOP ${day}`,
      resolutionConfidence: 0.6,
      resolutionStage: "model",
      resolvedCategory: "shopping",
    },
    select: { id: true },
  });

  return id;
};

const listedIds = async (client: Client) => {
  const { transactions } = await client.notifications.transactionsToCheck();

  return transactions.map(({ id }) => id);
};

let owner: Awaited<ReturnType<typeof createMember>>;
let other: Awaited<ReturnType<typeof createMember>>;
let earlier: string[];
let latest: string[];
let latestNotification: string;

beforeAll(async () => {
  await startTestDatabase();
});

beforeEach(async () => {
  owner = await createMember("owner");
  other = await createMember("other");

  earlier = [
    await createToCheck(owner.accountId, 1),
    await createToCheck(owner.accountId, 2),
  ];

  latest = [await createToCheck(owner.accountId, 3)];

  await notifyTransactionsToCheck(owner.id, earlier);
  latestNotification =
    (await notifyTransactionsToCheck(owner.id, latest)) ?? "";

  await notifyTransactionsToCheck(other.id, [
    await createToCheck(other.accountId, 4),
  ]);
});

describe("notifications.transactionsToCheck", () => {
  it("lists the transactions of every notification of the member, newest first", async () => {
    expect(await listedIds(clientOf(owner.id))).toEqual([
      ...latest,
      ...earlier.toReversed(),
    ]);
  });

  it("leaves out the transactions of other members", async () => {
    const listed = await listedIds(clientOf(other.id));

    expect(listed).toHaveLength(1);
    expect(listed).not.toContain(latest[0]);
  });

  it("leaves out a transaction once it is no longer to check", async () => {
    await clientOf(owner.id).budget.updateTransactionCategory({
      category: "shopping",
      transactionId: latest[0] ?? "",
    });

    expect(await listedIds(clientOf(owner.id))).toEqual(earlier.toReversed());
  });

  it("lists a transaction held by two notifications once", async () => {
    await prisma.notificationTransaction.create({
      data: {
        notificationId: latestNotification,
        transactionId: earlier[0] ?? "",
      },
    });

    expect(await listedIds(clientOf(owner.id))).toEqual([
      ...latest,
      ...earlier.toReversed(),
    ]);
  });

  it("leaves out the transactions of a dismissed notification until it is restored", async () => {
    const client = clientOf(owner.id);

    await client.notifications.dismiss({ id: latestNotification });

    expect(await listedIds(client)).toEqual(earlier.toReversed());

    await client.notifications.restore({ id: latestNotification });

    expect(await listedIds(client)).toEqual([
      ...latest,
      ...earlier.toReversed(),
    ]);
  });
});

describe("notifications.clearTransactionsToCheck", () => {
  it("clears every notification of the member and empties the list", async () => {
    await clientOf(owner.id).notifications.clearTransactionsToCheck();

    const { notifications } = await clientOf(owner.id).notifications.list();

    expect(await listedIds(clientOf(owner.id))).toEqual([]);
    expect(notifications).toEqual([]);
  });

  it("leaves the notifications of other members", async () => {
    await clientOf(owner.id).notifications.clearTransactionsToCheck();

    expect(await listedIds(clientOf(other.id))).toHaveLength(1);
  });

  it("keeps a dismissed notification, so Undo still restores its transactions", async () => {
    const client = clientOf(owner.id);

    await client.notifications.dismiss({ id: latestNotification });
    await client.notifications.clearTransactionsToCheck();

    expect(await listedIds(client)).toEqual([]);

    await client.notifications.restore({ id: latestNotification });

    expect(await listedIds(client)).toEqual(latest);
  });
});
