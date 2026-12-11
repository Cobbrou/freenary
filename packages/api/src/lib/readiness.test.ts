import { describe, expect, it } from "bun:test";

import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";

import { readinessResponse } from "./readiness";

const statusOf = (response: Effect.Effect<Response>) =>
  Effect.runPromise(
    response.pipe(
      Effect.map(({ status }) => status),
      Effect.provide(TestClock.layer())
    )
  );

describe("readinessResponse", () => {
  it("answers 200 when the database answers", async () => {
    expect(await statusOf(readinessResponse(() => Promise.resolve()))).toBe(
      200
    );
  });

  it("answers 503 when the database query fails", async () => {
    expect(
      await statusOf(
        readinessResponse(() => Promise.reject(new Error("connection refused")))
      )
    ).toBe(503);
  });

  it("answers 503 when the database takes longer than 3 seconds", async () => {
    const status = await statusOf(
      Effect.gen(function* waitPastTheTimeout() {
        const fiber = yield* Effect.forkChild(
          readinessResponse(() => Effect.runPromise(Effect.never))
        );

        yield* TestClock.adjust("2999 millis");
        const answeredEarly = fiber.pollUnsafe() !== undefined;

        yield* TestClock.adjust("1 millis");
        const response = yield* Fiber.join(fiber);

        return answeredEarly ? new Response("answered early") : response;
      })
    );

    expect(status).toBe(503);
  });
});
