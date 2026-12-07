import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { createRouterClient } from "@orpc/server";

import { contextOf } from "../testing";
import { appRouter } from "./index";

const clientOf = (userId: string) =>
  createRouterClient(appRouter, { context: contextOf(userId) });

const holdingOf = (label: string, valuationMinor: number) => ({
  code: `FR${label}`,
  codeType: "ISIN",
  currency: "EUR",
  label,
  providerHoldingId: label,
  quantity: "1.5",
  unitCost: "80.25",
  unrealisedGainMinor: 1000,
  valuationMinor,
});

const createInvestor = async () => {
  const userId = `investor-${randomUUID()}`;

  await prisma.user.create({
    data: {
      email: `${userId}@example.test`,
      firstName: "Investor",
      id: userId,
    },
  });

  await prisma.bankConnection.create({
    data: {
      accounts: {
        create: [
          {
            currency: "EUR",
            holdings: {
              create: [holdingOf("Small", 5000), holdingOf("Large", 90_000)],
            },
            name: "PEA",
            providerAccountId: "pea",
            type: "PEA",
          },
          {
            currency: "EUR",
            excluded: true,
            holdings: { create: [holdingOf("Hidden", 7000)] },
            name: "Old brokerage",
            providerAccountId: "brokerage",
            type: "BROKERAGE",
          },
        ],
      },
      institutionCountry: "FR",
      institutionId: "mock-bank",
      institutionName: "Mock Bank",
      provider: "mock",
      providerSessionId: randomUUID(),
      userId,
    },
  });

  return userId;
};

beforeAll(async () => {
  await startTestDatabase();
});

describe("portfolio.listHoldings", () => {
  it("lists every holding of counted accounts, largest first", async () => {
    const userId = await createInvestor();
    const { currency, holdings } =
      await clientOf(userId).portfolio.listHoldings();

    expect(currency).toBe("EUR");
    expect(
      holdings.map(
        ({ convertedValuationMinor, label, quantity, unitCost }) => ({
          convertedValuationMinor,
          label,
          quantity,
          unitCost,
        })
      )
    ).toEqual([
      {
        convertedValuationMinor: 90_000,
        label: "Large",
        quantity: "1.5",
        unitCost: "80.25",
      },
      {
        convertedValuationMinor: 5000,
        label: "Small",
        quantity: "1.5",
        unitCost: "80.25",
      },
    ]);
  });

  it("shows nothing of another user's holdings", async () => {
    await createInvestor();
    const strangerId = await createInvestor();

    await prisma.holding.deleteMany({
      where: { account: { connection: { userId: strangerId } } },
    });

    const { holdings } = await clientOf(strangerId).portfolio.listHoldings();

    expect(holdings).toEqual([]);
  });
});
