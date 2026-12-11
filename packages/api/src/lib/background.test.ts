import { describe, expect, it } from "bun:test";

import { Deferred, Effect } from "effect";

import { createBackground } from "./background";

const never = () => Effect.runPromise(Effect.never);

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

    await Effect.runPromise(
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
  });

  it("interrupts the jobs that outlast the timeout, and lets them clean up", async () => {
    const background = createBackground();
    const cleaned = Effect.runSync(Deferred.make<string>());

    background.run(
      Effect.never.pipe(
        Effect.onInterrupt(() => Deferred.succeed(cleaned, "cleaned up"))
      )
    );

    await Effect.runPromise(background.drain(never, 0));

    expect(await Effect.runPromise(Deferred.await(cleaned))).toBe("cleaned up");
  });
});
