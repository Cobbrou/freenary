import { Effect } from "effect";

export const lazySingleton = <T>(
  create: () => Promise<T>
): (() => Promise<T>) => {
  let pending: Promise<T> | null = null;

  return function getSingleton(): Promise<T> {
    if (pending === null) {
      const attempt = Effect.runPromise(
        Effect.tryPromise({
          catch: (cause) => cause,
          try: create,
        }).pipe(
          Effect.tapError(() =>
            Effect.sync(() => {
              if (pending === attempt) {
                pending = null;
              }
            })
          )
        )
      );

      pending = attempt;
    }

    return pending;
  };
};
