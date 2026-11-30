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
