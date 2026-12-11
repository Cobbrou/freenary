import { Effect, Fiber, Schedule } from "effect";
import type { Duration } from "effect";

type AnyFiber = Fiber.Fiber<unknown, unknown>;

const forkInto = (
  fibers: Set<AnyFiber>,
  work: Effect.Effect<unknown, unknown>
): void => {
  const fiber = Effect.runFork(work);

  fibers.add(fiber);
  fiber.addObserver(() => fibers.delete(fiber));
};

export const createBackground = () => {
  const timers = new Set<AnyFiber>();
  const jobs = new Set<AnyFiber>();

  const jobsSettled: Effect.Effect<void> = Effect.suspend(() =>
    jobs.size === 0
      ? Effect.void
      : Fiber.awaitAll([...jobs]).pipe(Effect.andThen(jobsSettled))
  );

  return {
    drain: (
      stopAcceptingRequests: () => Promise<void>,
      timeout: Duration.Input
    ): Effect.Effect<void> =>
      Effect.suspend(() => Fiber.interruptAll([...timers])).pipe(
        Effect.andThen(Effect.promise(stopAcceptingRequests)),
        Effect.andThen(jobsSettled),
        Effect.timeoutOption(timeout),
        Effect.andThen(Effect.suspend(() => Fiber.interruptAll([...jobs])))
      ),
    repeat: (
      task: Effect.Effect<unknown, unknown>,
      interval: Duration.Input
    ): void =>
      forkInto(timers, task.pipe(Effect.repeat(Schedule.spaced(interval)))),
    run: (job: Effect.Effect<unknown, unknown>): void => forkInto(jobs, job),
  };
};

export const background = createBackground();
