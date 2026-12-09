import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { createRouterClient } from "@orpc/server";
import { Effect, Schedule } from "effect";
import { Temporal } from "temporal-polyfill";

import { dateFromInstant } from "../lib/temporal";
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

const balanceOf = async (accountId: string) => {
  const account = await prisma.bankAccount.findUniqueOrThrow({
    select: { balanceMinor: true },
    where: { id: accountId },
  });

  return account.balanceMinor;
};

describe("manual transactions", () => {
  it("move the balance when one is added, edited and deleted", async () => {
    const owner = clientOf(await createUser("owner"));

    const { accountId } = await owner.portfolio.createManualAccount({
      balanceMinor: 100_000,
      currency: "EUR",
      name: "Cash",
      type: "CHECKING",
    });

    const { transactionId } = await owner.portfolio.createManualTransaction({
      accountId,
      amountMinor: -2500,
      category: "groceries",
      counterpartyName: "Market",
      date: "2026-12-01",
      description: "Vegetables",
    });

    const created = await prisma.transaction.findUniqueOrThrow({
      select: {
        amount: true,
        category: true,
        counterpartyName: true,
        currency: true,
        description: true,
        status: true,
      },
      where: { id: transactionId },
    });

    expect(created).toMatchObject({
      amount: -2500,
      category: "groceries",
      counterpartyName: "Market",
      currency: "EUR",
      description: "Vegetables",
      status: "BOOK",
    });

    expect(await balanceOf(accountId)).toBe(97_500);

    await owner.portfolio.updateManualTransaction({
      amountMinor: -4000,
      date: "2026-12-02",
      description: "Vegetables and fruit",
      transactionId,
    });

    expect(await balanceOf(accountId)).toBe(96_000);

    await owner.portfolio.deleteManualTransaction({ transactionId });

    expect(await balanceOf(accountId)).toBe(100_000);
    expect(
      await prisma.transaction.count({ where: { id: transactionId } })
    ).toBe(0);
  });

  it("refuses another user, and an account a bank syncs", async () => {
    const ownerId = await createUser("owner");
    const owner = clientOf(ownerId);
    const intruder = clientOf(await createUser("intruder"));

    const { accountId } = await owner.portfolio.createManualAccount({
      balanceMinor: 0,
      currency: "EUR",
      name: "Wallet",
      type: "CHECKING",
    });

    const { transactionId } = await owner.portfolio.createManualTransaction({
      accountId,
      amountMinor: 1000,
      date: "2026-12-01",
      description: "Gift",
    });

    const synced = await prisma.bankConnection.create({
      data: {
        accounts: {
          create: {
            currency: "EUR",
            name: "Checking",
            providerAccountId: "c",
            transactions: {
              create: {
                amount: -100,
                currency: "EUR",
                date: dateFromInstant(
                  Temporal.Instant.from("2026-12-01T00:00:00Z")
                ),
                providerTransactionId: "t",
              },
            },
          },
        },
        institutionName: "Mock Bank",
        provider: "mock",
        providerSessionId: randomUUID(),
        userId: ownerId,
      },
      select: {
        accounts: {
          select: { id: true, transactions: { select: { id: true } } },
        },
      },
    });

    const [syncedAccount] = synced.accounts;
    const syncedAccountId = syncedAccount?.id ?? "";
    const syncedTransactionId = syncedAccount?.transactions[0]?.id ?? "";
    const edit = { amountMinor: 1, date: "2026-12-01", description: "Edited" };

    const refusals = await Promise.all([
      codeOf(
        intruder.portfolio.createManualTransaction({ ...edit, accountId })
      ),
      codeOf(
        intruder.portfolio.updateManualTransaction({ ...edit, transactionId })
      ),
      codeOf(intruder.portfolio.deleteManualTransaction({ transactionId })),
      codeOf(
        owner.portfolio.createManualTransaction({
          ...edit,
          accountId: syncedAccountId,
        })
      ),
      codeOf(
        owner.portfolio.updateManualTransaction({
          ...edit,
          transactionId: syncedTransactionId,
        })
      ),
      codeOf(
        owner.portfolio.deleteManualTransaction({
          transactionId: syncedTransactionId,
        })
      ),
    ]);

    expect(new Set(refusals)).toEqual(new Set(["NOT_FOUND"]));
    expect(await balanceOf(accountId)).toBe(1000);
    expect(
      await prisma.transaction.count({
        where: { id: { in: [transactionId, syncedTransactionId] } },
      })
    ).toBe(2);
  });
});

describe("CSV import", () => {
  it("imports the rows once, moves the balance, and refuses a bad file", async () => {
    const owner = clientOf(await createUser("owner"));

    const { accountId } = await owner.portfolio.createManualAccount({
      balanceMinor: 10_000,
      currency: "EUR",
      name: "Cash",
      type: "CHECKING",
    });

    const csv =
      "date;amount;description;counterparty;category\n2026-12-01;-12,50;Bread;Bakery;groceries\n2026-12-02;100;Refund;;\n";

    expect(
      await owner.portfolio.importManualTransactions({ accountId, csv })
    ).toEqual({ imported: 2, skipped: 0 });

    expect(await balanceOf(accountId)).toBe(18_750);

    expect(
      await owner.portfolio.importManualTransactions({ accountId, csv })
    ).toEqual({ imported: 0, skipped: 2 });

    expect(await balanceOf(accountId)).toBe(18_750);

    expect(
      await codeOf(
        owner.portfolio.importManualTransactions({
          accountId,
          csv: "date,amount,description\nyesterday,-1,Tea\n",
        })
      )
    ).toBe("BAD_REQUEST");

    expect(await prisma.transaction.count({ where: { accountId } })).toBe(2);
  });
});
