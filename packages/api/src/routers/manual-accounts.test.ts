import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma, { MAX_SAFE_MINOR_UNITS } from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { createRouterClient } from "@orpc/server";
import { Effect, Schedule } from "effect";
import { Temporal } from "temporal-polyfill";

import {
  removeManualTransaction,
  shiftedBalanceOf,
} from "../lib/manual-balance";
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

const UNSTARTABLE_REMATCH = "no-rematch";

const refuseUnstartableRematches = async () => {
  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION reject_starting_a_rematch()
    RETURNS trigger AS $$
    BEGIN
      IF NEW."userId" LIKE '${UNSTARTABLE_REMATCH}-%' THEN
        RAISE EXCEPTION 'connection terminated';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await prisma.$executeRawUnsafe(`
    DROP TRIGGER IF EXISTS reject_starting_a_rematch_trigger ON "sync_run";
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER reject_starting_a_rematch_trigger
    BEFORE INSERT OR UPDATE ON "sync_run"
    FOR EACH ROW EXECUTE FUNCTION reject_starting_a_rematch();
  `);
};

beforeAll(async () => {
  await startTestDatabase();
});

afterAll(async () => {
  await prisma.$executeRawUnsafe(`
    DROP TRIGGER IF EXISTS reject_starting_a_rematch_trigger ON "sync_run";
  `);

  await prisma.$executeRawUnsafe(`
    DROP FUNCTION IF EXISTS reject_starting_a_rematch();
  `);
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

const storedBalancesOf = async (accountId: string) => {
  const select = { balanceMinor: true, currency: true } as const;
  const where = { accountId };

  return {
    balances: await prisma.accountBalance.findMany({ select, where }),
    held: await balanceOf(accountId),
    snapshots: await prisma.accountBalanceSnapshot.findMany({ select, where }),
  };
};

const openAccount = async (
  type: "CARD" | "CHECKING" | "LOAN" | "REAL_ESTATE",
  balanceMinor: number,
  ownerName = "owner"
) => {
  const owner = clientOf(await createUser(ownerName));

  const { accountId } = await owner.portfolio.createManualAccount({
    balanceMinor,
    currency: "EUR",
    name: "By hand",
    type,
  });

  return { accountId, owner };
};

const bread = { date: "2026-12-01", description: "Bread" };

describe("shiftedBalanceOf", () => {
  it("moves what a debt owes against the amount, whichever sign it is stored with", () => {
    expect(shiftedBalanceOf("CHECKING", 1000, -200)).toBe(800);
    expect(shiftedBalanceOf("LOAN", 1000, -200)).toBe(1200);
    expect(shiftedBalanceOf("LOAN", 1000, 1000)).toBe(0);
    expect(shiftedBalanceOf("CARD", -1000, -200)).toBe(-1200);
    expect(shiftedBalanceOf("CARD", -1000, 200)).toBe(-800);
    expect(shiftedBalanceOf("CARD", 0, -200)).toBe(200);
  });

  it("refuses a debt repaid past zero, and a balance past what a number holds", () => {
    expect(() => shiftedBalanceOf("LOAN", 1000, 1001)).toThrow(
      "less than nothing"
    );

    expect(() => shiftedBalanceOf("CHECKING", MAX_SAFE_MINOR_UNITS, 1)).toThrow(
      "too large"
    );
  });
});

describe("manual transactions", () => {
  it("raise what a card owes on an expense, and lower it on an income", async () => {
    const { accountId, owner } = await openAccount("CARD", 10_000);

    await owner.portfolio.createManualTransaction({
      ...bread,
      accountId,
      amountMinor: -2500,
    });

    expect(await netWorthOf(owner)).toMatchObject({ netWorthMinor: -12_500 });

    await owner.portfolio.createManualTransaction({
      ...bread,
      accountId,
      amountMinor: 4000,
    });

    expect(await netWorthOf(owner)).toMatchObject({ netWorthMinor: -8500 });
  });

  it("write nothing when the balance refuses the amount", async () => {
    const { accountId, owner } = await openAccount("LOAN", 10_000);

    const refusal = await codeOf(
      owner.portfolio.createManualTransaction({
        ...bread,
        accountId,
        amountMinor: 10_001,
      })
    );

    expect(refusal).toBe("PRECONDITION_FAILED");
    expect(await balanceOf(accountId)).toBe(10_000);
    expect(await prisma.transaction.count({ where: { accountId } })).toBe(0);
  });

  it("refuse a real-estate account, whose value is set instead", async () => {
    const { accountId, owner } = await openAccount("REAL_ESTATE", 10_000);

    expect(
      await codeOf(
        owner.portfolio.createManualTransaction({
          ...bread,
          accountId,
          amountMinor: -2500,
        })
      )
    ).toBe("BAD_REQUEST");

    expect(
      await codeOf(
        owner.portfolio.importManualTransactions({
          accountId,
          csv: "date,amount,description\n2026-12-01,-1,Tea\n",
        })
      )
    ).toBe("BAD_REQUEST");

    expect(await prisma.transaction.count({ where: { accountId } })).toBe(0);
    expect(await balanceOf(accountId)).toBe(10_000);
  });

  it("succeed once committed, even when the transfer rematch fails", async () => {
    const { accountId, owner } = await openAccount(
      "CHECKING",
      10_000,
      UNSTARTABLE_REMATCH
    );

    await refuseUnstartableRematches();
    await owner.portfolio.createManualTransaction({
      ...bread,
      accountId,
      amountMinor: -2500,
    });

    expect(await prisma.transaction.count({ where: { accountId } })).toBe(1);
    expect(await balanceOf(accountId)).toBe(7500);
  });

  it("keep the balance rows in step with the account", async () => {
    const { accountId, owner } = await openAccount("CHECKING", 10_000);

    await owner.portfolio.createManualTransaction({
      ...bread,
      accountId,
      amountMinor: -2500,
    });

    expect(await storedBalancesOf(accountId)).toMatchObject({
      balances: [{ balanceMinor: 7500, currency: "EUR" }],
      held: 7500,
      snapshots: [{ balanceMinor: 7500, currency: "EUR" }],
    });
  });

  it("start from zero on an account with no balance", async () => {
    const { accountId, owner } = await openAccount("CHECKING", 10_000);

    await prisma.bankAccount.update({
      data: { balanceMinor: null },
      where: { id: accountId },
    });

    await owner.portfolio.createManualTransaction({
      ...bread,
      accountId,
      amountMinor: -2500,
    });

    expect(await storedBalancesOf(accountId)).toMatchObject({
      balances: [{ balanceMinor: -2500 }],
      held: -2500,
    });
  });

  it("refuse a write made on an amount that changed meanwhile", async () => {
    const { accountId, owner } = await openAccount("CHECKING", 10_000);

    const { transactionId } = await owner.portfolio.createManualTransaction({
      ...bread,
      accountId,
      amountMinor: -2500,
    });

    const refusal = await codeOf(
      removeManualTransaction({
        account: { currency: "EUR", id: accountId },
        amount: -100,
        id: transactionId,
      })
    );

    expect(refusal).toBe("CONFLICT");
    expect(await balanceOf(accountId)).toBe(7500);
    expect(await prisma.transaction.count({ where: { accountId } })).toBe(1);
  });

  it("forget the category they were given once the money goes the other way", async () => {
    const { accountId, owner } = await openAccount("CHECKING", 10_000);

    const { transactionId } = await owner.portfolio.createManualTransaction({
      ...bread,
      accountId,
      amountMinor: -2500,
    });

    const resolved = {
      category: "groceries",
      isInternalTransfer: true,
      resolutionStage: "test",
      resolvedCategory: "groceries",
    };

    const readBack = () =>
      prisma.transaction.findUniqueOrThrow({
        select: { category: true, resolutionStage: true },
        where: { id: transactionId },
      });

    await prisma.transaction.update({
      data: resolved,
      where: { id: transactionId },
    });

    const edit = { ...bread, transactionId };

    await owner.portfolio.updateManualTransaction({
      ...edit,
      amountMinor: -3000,
    });

    expect(await readBack()).toMatchObject({ category: "groceries" });

    await owner.portfolio.updateManualTransaction({
      ...edit,
      amountMinor: 3000,
    });

    const flipped = await readBack();

    expect(flipped.category).toBeNull();
    expect(flipped.resolutionStage).not.toBe("test");
  });

  it("refuse a day outside 1970 to 2099", async () => {
    const { accountId, owner } = await openAccount("CHECKING", 10_000);

    const refusals = await Promise.all(
      ["1969-12-31", "2100-01-01"].map((date) =>
        codeOf(
          owner.portfolio.createManualTransaction({
            ...bread,
            accountId,
            amountMinor: -1,
            date,
          })
        )
      )
    );

    expect(refusals).toEqual(["BAD_REQUEST", "BAD_REQUEST"]);
  });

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

    await expect(
      owner.portfolio.importManualTransactions({
        accountId,
        csv: "date,amount,description\nyesterday,-1,Tea\n",
      })
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      data: { errors: [{ line: 2, problem: "bad-date", value: "" }] },
    });

    expect(await prisma.transaction.count({ where: { accountId } })).toBe(2);
  });

  it("imports nothing into another member's account, or one a bank syncs", async () => {
    const { accountId, owner } = await openAccount("CHECKING", 10_000);
    const ownerOfSynced = await createUser("owner");
    const synced = await prisma.bankConnection.create({
      data: {
        accounts: {
          create: { currency: "EUR", name: "Checking", providerAccountId: "c" },
        },
        institutionName: "Mock Bank",
        provider: "mock",
        providerSessionId: randomUUID(),
        userId: ownerOfSynced,
      },
      select: { accounts: { select: { id: true } } },
    });

    const csv = "date,amount,description\n2026-12-01,-1,Tea\n";
    const syncedId = synced.accounts[0]?.id ?? "";

    expect(
      await Promise.all([
        codeOf(
          clientOf(ownerOfSynced).portfolio.importManualTransactions({
            accountId,
            csv,
          })
        ),
        codeOf(
          clientOf(ownerOfSynced).portfolio.importManualTransactions({
            accountId: syncedId,
            csv,
          })
        ),
      ])
    ).toEqual(["NOT_FOUND", "NOT_FOUND"]);

    expect(
      await prisma.transaction.count({
        where: { accountId: { in: [accountId, syncedId] } },
      })
    ).toBe(0);

    expect(
      await owner.portfolio.importManualTransactions({ accountId, csv })
    ).toEqual({ imported: 1, skipped: 0 });
  });

  it("keeps none of the rows when the balance refuses their total", async () => {
    const { accountId, owner } = await openAccount("LOAN", 100);

    expect(
      await codeOf(
        owner.portfolio.importManualTransactions({
          accountId,
          csv: "date,amount,description\n2026-12-01,2,Repayment\n",
        })
      )
    ).toBe("PRECONDITION_FAILED");

    expect(await prisma.transaction.count({ where: { accountId } })).toBe(0);
    expect(await balanceOf(accountId)).toBe(100);
  });

  it("says when the balance would be too large", async () => {
    const { accountId, owner } = await openAccount(
      "CHECKING",
      MAX_SAFE_MINOR_UNITS
    );

    expect(
      await codeOf(
        owner.portfolio.importManualTransactions({
          accountId,
          csv: "date,amount,description\n2026-12-01,2,Gift\n",
        })
      )
    ).toBe("UNPROCESSABLE_CONTENT");
  });
});
