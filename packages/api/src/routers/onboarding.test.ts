import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { createRouterClient } from "@orpc/server";

import { contextOf } from "../testing";
import { appRouter } from "./index";

beforeAll(async () => {
  await startTestDatabase();
});

describe("onboarding.completeOnboarding", () => {
  it("finishes without a bank connection, for the caller only", async () => {
    const id = `member-${randomUUID()}`;
    const otherId = `other-${randomUUID()}`;

    await prisma.user.createMany({
      data: [id, otherId].map((userId) => ({
        email: `${userId}@example.test`,
        firstName: "Ada",
        id: userId,
      })),
    });

    const { onboarding } = createRouterClient(appRouter, {
      context: contextOf(id),
    });

    await onboarding.completeOnboarding({ taxCountries: ["FR"] });

    expect(await prisma.bankConnection.count({ where: { userId: id } })).toBe(
      0
    );

    expect(await onboarding.getStatus()).toEqual({
      completed: true,
      taxCountries: ["FR"],
    });

    const other = await prisma.user.findUniqueOrThrow({
      where: { id: otherId },
    });

    expect(other.onboardingCompletedAt).toBeNull();
  });
});
