import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { createRouterClient } from "@orpc/server";
import { Effect, Schedule } from "effect";

import { codeOf, contextOf } from "../testing";
import { appRouter } from "./index";

const SYNC_POLL_INTERVAL = "20 millis";

const clientOf = (userId: string) =>
  createRouterClient(appRouter, { context: contextOf(userId) });

type Client = ReturnType<typeof clientOf>;

const createUser = async (name: string) => {
  const id = `${name}-${randomUUID()}`;

  await prisma.user.create({
    data: { email: `${id}@example.test`, firstName: name, id },
  });

  return id;
};

const syncToTheEnd = async (client: Client) => {
  const { startedAt } = await client.budget.syncAccounts({ force: true });

  if (startedAt === null) {
    throw new TypeError("The sync did not start");
  }

  return await Effect.runPromise(
    Effect.promise(() => client.budget.getSyncOutcome({ startedAt })).pipe(
      Effect.repeat({
        schedule: Schedule.spaced(SYNC_POLL_INTERVAL),
        until: (outcome) => outcome !== null,
      })
    )
  );
};

const netWorthOf = async (client: Client) => {
  const { netWorth } = await client.portfolio.getOverview();

  return netWorth;
};

beforeAll(async () => {
  await startTestDatabase();
});

describe("manual accounts", () => {
  it("count an asset and a loan in net worth, and keep their balance through a sync", async () => {
    const owner = clientOf(await createUser("owner"));

    const { accountId: flatId } = await owner.portfolio.createManualAccount({
      balanceMinor: 25_000_000,
      currency: "EUR",
      name: "Flat",
      type: "REAL_ESTATE",
    });

    await owner.portfolio.createManualAccount({
      balanceMinor: 18_000_000,
      currency: "EUR",
      name: "Mortgage",
      type: "LOAN",
    });

    await owner.portfolio.setManualBalance({
      accountId: flatId,
      balanceMinor: 26_000_000,
    });

    expect(await netWorthOf(owner)).toMatchObject({
      assetClasses: [{ amountMinor: 26_000_000, assetClass: "property" }],
      liabilitiesMinor: 18_000_000,
      netWorthMinor: 8_000_000,
    });

    expect(await syncToTheEnd(owner)).toMatchObject({ failures: [] });
    expect(await netWorthOf(owner)).toMatchObject({ netWorthMinor: 8_000_000 });

    const { accounts } = await owner.portfolio.getOverview();

    const { connections } = await owner.bankConnection.listConnections();

    expect(accounts.every((account) => account.isManual)).toBe(true);
    expect(connections).toEqual([]);
  });

  it("refuses another user, and an account a bank syncs", async () => {
    const ownerId = await createUser("owner");
    const owner = clientOf(ownerId);
    const intruder = clientOf(await createUser("intruder"));

    const { accountId } = await owner.portfolio.createManualAccount({
      balanceMinor: 100_000,
      currency: "EUR",
      name: "Bitcoin",
      type: "UNKNOWN",
    });

    const synced = await prisma.bankConnection.create({
      data: {
        accounts: {
          create: { currency: "EUR", name: "Checking", providerAccountId: "c" },
        },
        institutionName: "Mock Bank",
        provider: "mock",
        providerSessionId: randomUUID(),
        userId: ownerId,
      },
      select: { accounts: { select: { id: true } } },
    });

    const syncedId = synced.accounts[0]?.id ?? "";

    const refusals = await Promise.all([
      codeOf(
        intruder.portfolio.setManualBalance({ accountId, balanceMinor: 1 })
      ),
      codeOf(intruder.portfolio.deleteManualAccount({ accountId })),
      codeOf(
        owner.portfolio.setManualBalance({
          accountId: syncedId,
          balanceMinor: 1,
        })
      ),
      codeOf(owner.portfolio.deleteManualAccount({ accountId: syncedId })),
    ]);

    expect(refusals).toEqual([
      "NOT_FOUND",
      "NOT_FOUND",
      "NOT_FOUND",
      "NOT_FOUND",
    ]);

    const deletion = await codeOf(
      owner.portfolio.deleteManualAccount({ accountId })
    );

    const remaining = await prisma.bankAccount.count({
      where: { id: { in: [accountId, syncedId] } },
    });

    expect({ deletion, remaining }).toEqual({ deletion: "OK", remaining: 1 });
  });
});
