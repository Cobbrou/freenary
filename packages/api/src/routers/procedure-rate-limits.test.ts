import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { createRouterClient } from "@orpc/server";

import { PROCEDURE_RATE_LIMITS } from "../lib/rate-limit";
import { codeOf, contextOf } from "../testing";
import { appRouter } from "./index";

type LimitedProcedure = keyof typeof PROCEDURE_RATE_LIMITS;

const createOperator = async (): Promise<string> => {
  const id = `operator-${randomUUID()}`;

  await prisma.user.create({
    data: {
      email: `${id}@example.test`,
      firstName: "Operator",
      id,
      role: "OPERATOR",
    },
  });

  return id;
};

const spendLimit = async (procedure: LimitedProcedure, userId: string) => {
  await prisma.rateLimit.create({
    data: {
      count: PROCEDURE_RATE_LIMITS[procedure].max,
      id: randomUUID(),
      key: `${procedure}:${userId}`,
      lastRequest: BigInt(Date.now()),
    },
  });
};

const ANSWER_CODES: Record<
  LimitedProcedure,
  (client: ReturnType<typeof clientOf>) => Promise<string>
> = {
  "data-export": (client) => codeOf(client.dataExport.download()),
  "instance-check": (client) =>
    codeOf(
      client.instance.check({
        integrationId: "email",
        values: {},
        variantId: "smtp",
      })
    ),
  "manual-csv-import": async (client) => {
    const { accountId } = await client.portfolio.createManualAccount({
      balanceMinor: 0,
      currency: "EUR",
      name: "Cash",
      type: "CHECKING",
    });

    return codeOf(
      client.portfolio.importManualTransactions({
        accountId,
        csv: "date,amount,description\n2026-12-01,-1,Tea\n",
      })
    );
  },
  recategorise: (client) => codeOf(client.budget.recategorise()),
  "suggest-categories": (client) =>
    codeOf(
      client.budget.suggestCategories({
        direction: "outgoing",
        query: "bakery",
      })
    ),
};

const clientOf = (userId: string) =>
  createRouterClient(appRouter, { context: contextOf(userId) });

beforeAll(async () => {
  await startTestDatabase();
});

describe("PROCEDURE_RATE_LIMITS", () => {
  it.each(Object.keys(ANSWER_CODES) as LimitedProcedure[])(
    "refuses %s once the caller has spent the limit",
    async (procedure) => {
      const userId = await createOperator();
      await spendLimit(procedure, userId);

      expect(await ANSWER_CODES[procedure](clientOf(userId))).toBe(
        "TOO_MANY_REQUESTS"
      );
    }
  );

  it("counts each caller apart", async () => {
    const [spent, fresh] = await Promise.all([
      createOperator(),
      createOperator(),
    ]);

    await spendLimit("suggest-categories", spent);

    expect(await ANSWER_CODES["suggest-categories"](clientOf(fresh))).toBe(
      "OK"
    );
  });

  it("does not count a CSV file it cannot read", async () => {
    const userId = await createOperator();
    const client = clientOf(userId);
    const { accountId } = await client.portfolio.createManualAccount({
      balanceMinor: 0,
      currency: "EUR",
      name: "Cash",
      type: "CHECKING",
    });

    expect(
      await codeOf(
        client.portfolio.importManualTransactions({ accountId, csv: "nothing" })
      )
    ).toBe("BAD_REQUEST");

    expect(
      await prisma.rateLimit.count({
        where: { key: `manual-csv-import:${userId}` },
      })
    ).toBe(0);
  });
});
