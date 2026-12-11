import { Effect, Fiber, Option, Schedule } from "effect";
import type { Duration } from "effect";

type AnyFiber = Fiber.Fiber<unknown, unknown>;

export type DrainOutcome = "interrupted" | "settled";

const forkInto = (
  fibers: Set<AnyFiber>,
  work: Effect.Effect<unknown, unknown>,
  options: Effect.RunOptions
): void => {
  const fiber = Effect.runFork(work, options);

  fibers.add(fiber);
  fiber.addObserver(() => fibers.delete(fiber));
};

const untilEmpty = (
  fibers: Set<AnyFiber>,
  step: (snapshot: AnyFiber[]) => Effect.Effect<unknown>
): Effect.Effect<void> =>
  Effect.suspend(() =>
    fibers.size === 0
      ? Effect.void
      : step([...fibers]).pipe(Effect.andThen(untilEmpty(fibers, step)))
  );

export const createBackground = () => {
  const timers = new Set<AnyFiber>();
  const jobs = new Set<AnyFiber>();
  const closing = new AbortController();
  let isDraining = false;

  return {
    drain: (
      stopAcceptingRequests: () => Promise<void>,
      timeout: Duration.Input
    ): Effect.Effect<DrainOutcome> =>
      Effect.suspend(() => {
        isDraining = true;

        return Fiber.interruptAll([...timers]);
      }).pipe(
        Effect.andThen(Effect.promise(stopAcceptingRequests)),
        Effect.andThen(untilEmpty(jobs, Fiber.awaitAll)),
        Effect.timeoutOption(timeout),
        Effect.tap(() => Effect.sync(() => closing.abort())),
        Effect.flatMap((settled) =>
          untilEmpty(jobs, Fiber.interruptAll).pipe(
            Effect.as<DrainOutcome>(
              Option.isSome(settled) ? "settled" : "interrupted"
            )
          )
        )
      ),
    isClosing: (): boolean => isDraining,
    repeat: (
      task: Effect.Effect<unknown, unknown>,
      interval: Duration.Input
    ): void =>
      forkInto(timers, task.pipe(Effect.repeat(Schedule.spaced(interval))), {}),
    run: (job: Effect.Effect<unknown, unknown>): void =>
      forkInto(jobs, job, { signal: closing.signal }),
  };
};

export type Background = ReturnType<typeof createBackground>;

export const background = createBackground();
