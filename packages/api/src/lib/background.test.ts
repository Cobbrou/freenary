import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Deferred, Effect } from "effect";
import type { Temporal } from "temporal-polyfill";

import { concludeRun } from "../categorisation/run";
import { createBackground } from "./background";
import { claimSyncRun, createSyncReporter } from "./sync-progress";
import type { BudgetPipelineReason } from "./sync-progress";
import { dateFromInstant } from "./temporal";

beforeAll(async () => {
  await startTestDatabase();
});

const never = () => Effect.runPromise(Effect.never);

const nothingToWaitFor = () => Promise.resolve();

describe("background.drain", () => {
  it("stops the timers, then waits for requests and the jobs they started", async () => {
    const background = createBackground();
    const events: string[] = [];

    background.repeat(
      Effect.never.pipe(
        Effect.onInterrupt(() => Effect.sync(() => events.push("timer")))
      ),
      "1 hour"
    );

    const followUp = Effect.sync(() => events.push("follow-up job"));

    const drained = await Effect.runPromise(
      background.drain(async () => {
        await Promise.resolve();
        events.push("requests");

        background.run(
          Effect.yieldNow.pipe(
            Effect.andThen(
              Effect.sync(() => {
                events.push("job");
                background.run(followUp);
              })
            )
          )
        );
      }, "5 seconds")
    );

    expect(events).toEqual(["timer", "requests", "job", "follow-up job"]);
    expect(drained).toBe("settled");
  });

  it("interrupts the jobs that outlast the timeout, and lets them clean up", async () => {
    const background = createBackground();
    const cleaned = Effect.runSync(Deferred.make<string>());

    background.run(
      Effect.never.pipe(
        Effect.onInterrupt(() => Deferred.succeed(cleaned, "cleaned up"))
      )
    );

    expect(await Effect.runPromise(background.drain(never, 0))).toBe(
      "interrupted"
    );

    expect(await Effect.runPromise(Deferred.await(cleaned))).toBe("cleaned up");
  });

  it("interrupts and waits for a job started after the timeout", async () => {
    const background = createBackground();
    const events: string[] = [];

    background.run(
      Effect.never.pipe(
        Effect.onInterrupt(() =>
          Effect.sleep("20 millis").pipe(
            Effect.andThen(
              Effect.sync(() =>
                background.run(
                  Effect.never.pipe(
                    Effect.onInterrupt(() =>
                      Effect.sleep("20 millis").pipe(
                        Effect.andThen(
                          Effect.sync(() => events.push("late job cleaned up"))
                        )
                      )
                    )
                  )
                )
              )
            )
          )
        )
      )
    );

    await Effect.runPromise(background.drain(nothingToWaitFor, 0));

    expect(events).toEqual(["late job cleaned up"]);
  });

  it("interrupts a job started once the drain has finished", async () => {
    const background = createBackground();
    const cleaned = Effect.runSync(Deferred.make<string>());

    await Effect.runPromise(background.drain(nothingToWaitFor, 0));

    background.run(
      Effect.never.pipe(
        Effect.onInterrupt(() => Deferred.succeed(cleaned, "cleaned up"))
      )
    );

    expect(await Effect.runPromise(Deferred.await(cleaned))).toBe("cleaned up");
  });
});

const claimedRun = async (
  userId: string,
  phase: "CATEGORISING" | "IMPORTING"
) => {
  const claimedAt = await claimSyncRun(userId, phase);

  if (claimedAt === null) {
    throw new Error("The sync run is already claimed");
  }

  const finishedWrites: unknown[] = [];

  const reporter = createSyncReporter(userId, phase, claimedAt, (args) => {
    if (args.data.phase === "FINISHED") {
      finishedWrites.push(args.data.failures);
    }

    return prisma.syncRun.updateMany(args);
  });

  return { claimedAt, finishedWrites, reporter };
};

const memberWithRun = async (phase: "CATEGORISING" | "IMPORTING") => {
  const userId = `background-${randomUUID()}`;

  await prisma.user.create({
    data: { email: `${userId}@example.test`, firstName: "Pat", id: userId },
  });

  return { claimRun: () => claimedRun(userId, phase), userId };
};

const syncRunOf = (userId: string) =>
  prisma.syncRun.findUniqueOrThrow({ where: { userId } });

describe("background.drain with a sync run in progress", () => {
  it.each([
    { phase: "IMPORTING", reason: { kind: "sync-run" } },
    { phase: "CATEGORISING", reason: { kind: "categorisation" } },
  ] as const)(
    "records an interrupted $phase run as finished exactly once",
    async ({ phase, reason }) => {
      const background = createBackground();
      const { claimRun, userId } = await memberWithRun(phase);
      const { finishedWrites, reporter } = await claimRun();

      background.run(
        concludeRun(Effect.never, {
          reporter,
          startAgain: () => Promise.resolve(null),
          userId,
          whenItFails: reason,
        })
      );

      await Effect.runPromise(background.drain(nothingToWaitFor, 0));

      expect(finishedWrites).toEqual([[reason]]);
      expect(await syncRunOf(userId)).toMatchObject({
        categorised: 0,
        failures: [reason],
        phase: "FINISHED",
      });
    }
  );

  it("records a follow-up run started while the interrupted run concludes", async () => {
    const background = createBackground();
    const { claimRun, userId } = await memberWithRun("IMPORTING");
    const first = await claimRun();
    const reason: BudgetPipelineReason = { kind: "categorisation" };
    let followUp:
      | { claimedAt: Temporal.Instant; finishedWrites: unknown[] }
      | undefined;

    await prisma.syncRun.update({
      data: { transfersStale: true },
      where: { userId },
    });

    const startAgain = async () => {
      await Effect.runPromise(Effect.sleep("50 millis"));

      const second = await claimedRun(userId, "CATEGORISING");

      followUp = second;

      background.run(
        concludeRun(Effect.never, {
          reporter: second.reporter,
          startAgain: () => Promise.resolve(null),
          userId,
          whenItFails: reason,
        })
      );

      return second.claimedAt;
    };

    background.run(
      concludeRun(
        Effect.succeed({
          categorised: 3,
          failures: [],
          matching: { hasRematchFailed: false },
        }),
        {
          reporter: first.reporter,
          startAgain,
          userId,
          whenItFails: { kind: "sync-run" },
        }
      )
    );

    await Effect.runPromise(background.drain(nothingToWaitFor, 0));

    expect(first.finishedWrites).toEqual([[]]);
    expect(followUp?.finishedWrites).toEqual([[reason]]);
    expect(await syncRunOf(userId)).toMatchObject({
      failures: [reason],
      phase: "FINISHED",
      startedAt: followUp && dateFromInstant(followUp.claimedAt),
    });
  });
});
