import prisma from "@freenary/db";
import { Effect } from "effect";

const DATABASE_ANSWER_TIMEOUT = "3 seconds";

export const readinessResponse = (
  askDatabase: () => PromiseLike<void> = async () => {
    await prisma.$queryRaw`SELECT 1`;
  }
): Effect.Effect<Response> =>
  Effect.tryPromise(askDatabase).pipe(
    Effect.timeout(DATABASE_ANSWER_TIMEOUT),
    Effect.map(() => new Response("OK")),
    Effect.catchCause((cause) =>
      Effect.logWarning("[health] PostgreSQL did not answer", cause).pipe(
        Effect.as(new Response("Database unreachable", { status: 503 }))
      )
    )
  );
