import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";

import { mockProvider } from "../providers/mock";
import type { ProviderAccount } from "../providers/types";
import { refreshProviderAccounts } from "./bank-sync";

beforeAll(async () => {
  await startTestDatabase();
});

const connectionOf = async (userId: string) => {
  await prisma.user.create({
    data: { email: `${userId}@example.test`, firstName: "Pat", id: userId },
  });

  const { id } = await prisma.bankConnection.create({
    data: {
      institutionCountry: "FR",
      institutionId: "mock-bank",
      institutionName: "Mock Bank",
      provider: "mock",
      providerSessionId: userId,
      userId,
    },
    select: { id: true },
  });

  return {
    accounts: [],
    id,
    institutionBic: null,
    institutionCountry: "FR",
    institutionGroup: null,
    institutionName: "Mock Bank",
    lastSyncedAt: null,
    provider: "mock",
    providerSessionId: userId,
    status: "ACTIVE",
    userId,
  };
};

const listing = (accounts: ProviderAccount[]) => ({
  ...mockProvider,
  fetchAccounts: () => Promise.resolve(accounts),
});

const checking: ProviderAccount = {
  balanceMinor: 120_000,
  currency: "EUR",
  name: "Compte cheque",
  providerAccountId: "checking",
  type: "CHECKING",
};

const pea: ProviderAccount = {
  balanceMinor: 1_250_000,
  currency: "EUR",
  iban: "FR7612345000010000000000001",
  isShared: false,
  name: "PEA",
  providerAccountId: "pea",
  type: "PEA",
};

describe("refreshProviderAccounts", () => {
  it("records an account the provider lists without sharing it, with no balance, and does not sync it", async () => {
    const connection = await connectionOf(`not-shared-${randomUUID()}`);

    const rows = await refreshProviderAccounts(
      listing([checking, pea]),
      connection,
      null
    );

    expect(rows.map(({ providerAccountId }) => providerAccountId)).toEqual([
      "checking",
    ]);

    const stored = await prisma.bankAccount.findFirstOrThrow({
      select: {
        _count: { select: { balances: true } },
        balanceMinor: true,
        iban: true,
        inConsent: true,
        providerShared: true,
      },
      where: { connectionId: connection.id, providerAccountId: "pea" },
    });

    expect(stored).toMatchObject({
      _count: { balances: 0 },
      balanceMinor: null,
      iban: pea.iban ?? null,
      inConsent: false,
      providerShared: false,
    });
  });

  it("forgets the provider's refusal once the provider stops listing the account", async () => {
    const connection = await connectionOf(`unlisted-${randomUUID()}`);

    await refreshProviderAccounts(listing([checking, pea]), connection, null);
    await refreshProviderAccounts(listing([checking]), connection, null);

    const stored = await prisma.bankAccount.findFirstOrThrow({
      select: { inConsent: true, providerShared: true },
      where: { connectionId: connection.id, providerAccountId: "pea" },
    });

    expect(stored).toMatchObject({
      inConsent: false,
      providerShared: true,
    });
  });
});

const valuedOn = (balanceAt: string, balanceMinor: number) =>
  listing([{ ...pea, balanceAt, balanceMinor, isShared: true }]);

describe("balance snapshots", () => {
  it("keeps one balance per account, currency and day, the last sync of the day winning", async () => {
    const connection = await connectionOf(`snapshots-${randomUUID()}`);

    await refreshProviderAccounts(
      valuedOn("2026-11-02T08:00:00.000Z", 1_000_000),
      connection,
      null
    );

    await refreshProviderAccounts(
      valuedOn("2026-11-02T18:00:00.000Z", 1_010_000),
      connection,
      null
    );

    await refreshProviderAccounts(
      valuedOn("2026-11-03T08:00:00.000Z", 990_000),
      connection,
      null
    );

    const snapshots = await prisma.accountBalanceSnapshot.findMany({
      orderBy: { day: "asc" },
      select: { balanceMinor: true, currency: true, day: true },
      where: { account: { connectionId: connection.id } },
    });

    expect(
      snapshots.map(({ balanceMinor, currency, day }) => ({
        balanceMinor,
        currency,
        day: day.toISOString(),
      }))
    ).toEqual([
      {
        balanceMinor: 1_010_000,
        currency: "EUR",
        day: "2026-11-02T00:00:00.000Z",
      },
      {
        balanceMinor: 990_000,
        currency: "EUR",
        day: "2026-11-03T00:00:00.000Z",
      },
    ]);
  });
});
